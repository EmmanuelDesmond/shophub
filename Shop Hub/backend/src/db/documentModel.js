const { randomUUID } = require('crypto');
const { query } = require('./postgres');

const ARRAY_PATHS = new Set(['items', 'reviews', 'addresses', 'replies', 'wishlist', 'tags', 'images', 'subcategories']);
const NUMERIC_FIELDS = new Set([
    'amount', 'commissionAmount', 'discount', 'discountAmount', 'discountValue', 'grossAmount',
    'maxDiscount', 'minOrderAmount', 'netAmount', 'originalPrice', 'paidTotal', 'price',
    'rating', 'refundAmount', 'reviewCount', 'sales', 'shippingAmount', 'soldCount',
    'stock', 'subtotal', 'taxAmount', 'total', 'totalAmount', 'usedCount', 'usageLimit',
    'viewCount', 'weight'
]);
const models = new Map();

const clone = (value) => value === undefined ? undefined : JSON.parse(JSON.stringify(value));

const serializeValue = (value) => {
    if (value === undefined || value === null) return value;
    if (value instanceof Date) return value.toISOString();
    if (Array.isArray(value)) return value.map(serializeValue);
    if (typeof value.toJSON === 'function') return value.toJSON();
    if (typeof value === 'object') {
        const result = {};
        for (const [key, nestedValue] of Object.entries(value)) result[key] = serializeValue(nestedValue);
        if (result._id && result.id === undefined) result.id = String(result._id);
        return result;
    }
    return value;
};

const safePath = (path) => {
    const parts = String(path).split('.');
    if (!parts.every((part) => /^[A-Za-z0-9_]+$/.test(part))) {
        throw new Error(`Unsupported database field path: ${path}`);
    }
    return parts;
};

const bind = (values, value) => {
    values.push(value);
    return `$${values.length}`;
};

const scalarExpression = (path, value, alias = 'd') => {
    if (path === '_id' || path === 'id') return `${alias}.id::text`;
    if (path === 'createdAt') return `${alias}.created_at`;
    if (path === 'updatedAt') return `${alias}.updated_at`;

    const parts = safePath(path);
    if (parts.length > 1 && ARRAY_PATHS.has(parts[0]) && !/^\d+$/.test(parts[1])) {
        const arrayName = parts.shift();
        const nestedPath = parts.map((part) => `'${part}'`).join(',');
        const expression = `elem #>> ARRAY[${nestedPath}]`;
        return {
            arrayName,
            expression,
            isArrayElement: true
        };
    }

    const jsonPath = parts.map((part) => `'${part}'`).join(',');
    let expression = `${alias}.data #>> ARRAY[${jsonPath}]`;

    if (value instanceof Date || /At$/.test(path)) {
        expression = `NULLIF(${expression}, '')::timestamptz`;
    } else if (typeof value === 'number' || NUMERIC_FIELDS.has(parts[parts.length - 1])) {
        expression = `NULLIF(${expression}, '')::numeric`;
    } else if (typeof value === 'boolean') {
        expression = `NULLIF(${expression}, '')::boolean`;
    }

    return expression;
};

const normalizeQueryValue = (value) => {
    if (value && typeof value === 'object' && !Array.isArray(value) && value._id) {
        return String(value._id);
    }
    if (value instanceof Date) return value.toISOString();
    return value;
};

const compileOperator = (expression, operator, value, values, fieldPath) => {
    const normalized = normalizeQueryValue(value);

    if (operator === '$exists') {
        if (fieldPath) {
            const jsonPath = safePath(fieldPath).map((part) => `'${part}'`).join(',');
            return `d.data #> ARRAY[${jsonPath}] ${normalized ? 'IS NOT NULL' : 'IS NULL'}`;
        }
        return normalized ? `${expression} IS NOT NULL` : `${expression} IS NULL`;
    }
    if (operator === '$regex') {
        const pattern = value instanceof RegExp ? value.source : String(value);
        const flags = value instanceof RegExp ? value.flags : '';
        const placeholder = bind(values, pattern);
        return `${expression} ${flags.includes('i') ? '~*' : '~'} ${placeholder}`;
    }
    if (operator === '$in' || operator === '$nin') {
        if (!Array.isArray(normalized)) throw new Error(`${operator} requires an array`);
        if (normalized.length === 0) return operator === '$in' ? 'FALSE' : 'TRUE';
        const placeholders = normalized.map((item) => bind(values, normalizeQueryValue(item)));
        return `${expression} ${operator === '$in' ? 'IN' : 'NOT IN'} (${placeholders.join(', ')})`;
    }
    if (operator === '$ne') {
        if (normalized === null) return `${expression} IS NOT NULL`;
        return `${expression} <> ${bind(values, normalized)}`;
    }
    if (operator === '$eq') {
        if (normalized === null) return `${expression} IS NULL`;
        return `${expression} = ${bind(values, normalized)}`;
    }

    const comparisonOperators = {
        $gt: '>',
        $gte: '>=',
        $lt: '<',
        $lte: '<='
    };
    if (comparisonOperators[operator]) {
        return `${expression} ${comparisonOperators[operator]} ${bind(values, normalized)}`;
    }

    throw new Error(`Unsupported database query operator: ${operator}`);
};

const compileField = (path, condition, values) => {
    if (path === '__v') return 'TRUE';
    if (path === 'tags' && condition && typeof condition === 'object' && condition.$regex) {
        const pattern = condition.$regex instanceof RegExp ? condition.$regex.source : String(condition.$regex);
        const flags = condition.$regex instanceof RegExp ? condition.$regex.flags : String(condition.$options || '');
        const placeholder = bind(values, pattern);
        return `EXISTS (SELECT 1 FROM jsonb_array_elements_text(COALESCE(d.data->'tags', '[]'::jsonb)) AS tag WHERE tag ${flags.includes('i') ? '~*' : '~'} ${placeholder})`;
    }
    const rawExpression = scalarExpression(path, condition);
    const expressionInfo = typeof rawExpression === 'string'
        ? { expression: rawExpression, path }
        : rawExpression;
    const operators = condition instanceof RegExp
        ? { $regex: condition }
        : condition && typeof condition === 'object' && !(condition instanceof Date) && !Array.isArray(condition)
            ? condition
            : null;

    let conditionSql;
    if (operators && Object.keys(operators).some((key) => key.startsWith('$'))) {
        const pieces = Object.entries(operators)
            .filter(([operator]) => operator !== '$options')
            .map(([operator, value]) => {
                const expression = expressionInfo.expression;
                if (operator === '$regex') {
                    const pattern = value instanceof RegExp ? value.source : String(value);
                    const flags = value instanceof RegExp ? value.flags : String(operators.$options || '');
                    const placeholder = bind(values, pattern);
                    return `${expression} ${flags.includes('i') ? '~*' : '~'} ${placeholder}`;
                }
                return compileOperator(expression, operator, value, values, expressionInfo.path);
            });
        conditionSql = pieces.length ? pieces.join(' AND ') : 'TRUE';
    } else {
        const normalized = normalizeQueryValue(condition);
        conditionSql = normalized === null
            ? `${expressionInfo.expression} IS NULL`
            : `${expressionInfo.expression} = ${bind(values, normalized)}`;
    }

    if (expressionInfo.isArrayElement) {
        return `EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(d.data->'${expressionInfo.arrayName}', '[]'::jsonb)) AS elem WHERE ${conditionSql})`;
    }

    return conditionSql;
};

const compileFilter = (filter, values) => {
    if (!filter || Object.keys(filter).length === 0) return 'TRUE';

    return Object.entries(filter).map(([field, condition]) => {
        if (field === '$or' || field === '$and') {
            if (!Array.isArray(condition)) throw new Error(`${field} requires an array`);
            if (condition.length === 0) return field === '$or' ? 'FALSE' : 'TRUE';
            const joiner = field === '$or' ? ' OR ' : ' AND ';
            return `(${condition.map((item) => compileFilter(item, values)).join(joiner)})`;
        }
        if (field === '$text') {
            const search = condition && condition.$search;
            if (typeof search !== 'string') throw new Error('$text.$search must be a string');
            const placeholder = bind(values, search);
            return `to_tsvector('simple', COALESCE(d.data->>'name', '') || ' ' || COALESCE(d.data->>'description', '') || ' ' || COALESCE(d.data->>'tags', '')) @@ websearch_to_tsquery('simple', ${placeholder})`;
        }
        return compileField(field, condition, values);
    }).join(' AND ');
};

const cloneAndDecorateArrays = (data) => {
    for (const key of ['addresses', 'reviews', 'replies']) {
        if (Array.isArray(data[key])) {
            for (const item of data[key]) {
                if (item && item._id && !Object.prototype.hasOwnProperty.call(item, 'id')) {
                    Object.defineProperty(item, 'id', { enumerable: false, value: String(item._id) });
                }
            }
            Object.defineProperties(data[key], {
                id: {
                    enumerable: false,
                    value: (id) => data[key].find((item) => String(item._id) === String(id))
                },
                pull: {
                    enumerable: false,
                    value: (id) => {
                        const index = data[key].findIndex((item) => String(item._id) === String(id));
                        if (index >= 0) data[key].splice(index, 1);
                    }
                }
            });
        }
    }
    return data;
};

const addSubdocumentIds = (data, config) => {
    for (const field of config.subdocumentArrays || []) {
        if (!Array.isArray(data[field])) continue;
        data[field] = data[field].map((item) => {
            const subdocument = { ...item, _id: item._id || randomUUID() };
            Object.defineProperty(subdocument, 'id', { enumerable: false, value: String(subdocument._id) });
            return subdocument;
        });
    }
};

const normalizeReferences = (data, relations) => {
    for (const path of Object.keys(relations || {})) {
        const parts = path.split('.');
        const normalizeAt = (target, index) => {
            if (target == null) return;
            if (Array.isArray(target)) {
                for (const item of target) normalizeAt(item, index);
                return;
            }
            const field = parts[index];
            if (index === parts.length - 1) {
                const value = target[field];
                if (Array.isArray(value)) {
                    target[field] = value.map((item) => item && typeof item === 'object' ? item._id : item);
                } else if (value && typeof value === 'object') {
                    target[field] = value._id;
                }
                return;
            }
            normalizeAt(target[field], index + 1);
        };
        normalizeAt(data, 0);
    }
};

const plainDocument = (document, includeVirtuals = true) => {
    const result = {};
    for (const key of Object.keys(document)) {
        if (!key.startsWith('$')) result[key] = serializeValue(document[key]);
    }
    result._id = String(document._id);
    result.id = String(document._id);
    if (includeVirtuals && document._model.config.virtuals) {
        Object.assign(result, document._model.config.virtuals(document));
    }
    return result;
};

class Document {
    constructor(model, row, options = {}) {
        const data = clone(row.data || {});
        Object.defineProperty(this, '_model', { enumerable: false, value: model });
        Object.defineProperty(this, '_persisted', { enumerable: false, writable: true, value: Boolean(row.id) });
        Object.defineProperty(this, '_selectedFields', { enumerable: false, writable: true, value: options.selectedFields || null });
        Object.assign(this, cloneAndDecorateArrays(data));
        this._id = String(row.id || data._id || randomUUID());
        this.id = this._id;
        this.createdAt = row.created_at || data.createdAt || new Date();
        this.updatedAt = row.updated_at || data.updatedAt || this.createdAt;

        for (const [field, value] of Object.entries(model.config.defaults || {})) {
            if (this[field] === undefined) this[field] = clone(value);
        }
        for (const [name, method] of Object.entries(model.config.methods || {})) {
            Object.defineProperty(this, name, { enumerable: false, value: method.bind(this) });
        }
        if (model.config.virtuals) {
            for (const name of Object.keys(model.config.virtuals(this))) {
                Object.defineProperty(this, name, {
                    enumerable: false,
                    configurable: true,
                    get: () => model.config.virtuals(this)[name]
                });
            }
        }
        Object.defineProperty(this, 'toString', {
            enumerable: false,
            value: () => String(this._id)
        });
    }

    async save() {
        await this._model.config.beforeSave?.(this);
        addSubdocumentIds(this, this._model.config);
        const payload = {};
        for (const key of Object.keys(this)) {
            if (!['_id', 'id', 'createdAt', 'updatedAt'].includes(key) && !key.startsWith('$')) {
                payload[key] = clone(this[key]);
            }
        }
        normalizeReferences(payload, this._model.config.relations);

        if (this._persisted) {
            const result = await query(
                `UPDATE app_documents
                 SET data = $1::jsonb, updated_at = NOW()
                 WHERE collection = $2 AND id = $3::uuid
                 RETURNING created_at, updated_at`,
                [JSON.stringify(payload), this._model.collection, this._id]
            );
            if (!result.rowCount) throw new Error(`${this._model.collection} record no longer exists`);
            this.createdAt = result.rows[0].created_at;
            this.updatedAt = result.rows[0].updated_at;
        } else {
            const result = await query(
                `INSERT INTO app_documents (collection, id, data)
                 VALUES ($1, $2::uuid, $3::jsonb)
                 RETURNING created_at, updated_at`,
                [this._model.collection, this._id, JSON.stringify(payload)]
            );
            this.createdAt = result.rows[0].created_at;
            this.updatedAt = result.rows[0].updated_at;
            this._persisted = true;
        }
        return this;
    }

    async populate(pathOrOptions, projection) {
        const options = typeof pathOrOptions === 'string'
            ? { path: pathOrOptions, select: projection }
            : pathOrOptions;
        await populateDocument(this, options);
        return this;
    }

    toObject() {
        return plainDocument(this);
    }

    toJSON() {
        const result = plainDocument(this);
        if (this._model.collection === 'users') {
            delete result.password;
            delete result.passwordHash;
        }
        return result;
    }
}

const applyProjection = (document, projection) => {
    if (!projection) return document;
    const fields = String(projection).split(/\s+/).filter(Boolean);
    const included = fields.filter((field) => !field.startsWith('-') && !field.startsWith('+'));
    const excluded = fields.filter((field) => field.startsWith('-')).map((field) => field.slice(1));
    const forceIncluded = fields.filter((field) => field.startsWith('+')).map((field) => field.slice(1));

    if (included.length) {
        const selected = { _id: document._id, id: document.id, createdAt: document.createdAt, updatedAt: document.updatedAt };
        for (const field of [...included, ...forceIncluded]) {
            if (document[field] !== undefined) selected[field] = document[field];
        }
        return selected;
    }
    for (const field of excluded) delete document[field];
    return document;
};

const relationModel = (document, path) => {
    const relation = document._model.config.relations?.[path];
    return relation ? models.get(relation) : null;
};

const populateValue = async (owner, path, value, options) => {
    if (value == null) return value;
    const targetModel = relationModel(owner, path);
    if (!targetModel) return value;

    const matches = async (id) => {
        const target = await targetModel.findById(id);
        if (!target) return null;
        if (options.match && !matchesFilterInMemory(target, options.match)) return null;
        return applyProjection(target, options.select);
    };

    if (Array.isArray(value)) {
        return Promise.all(value.map(async (item) => {
            const id = item && typeof item === 'object' ? item._id : item;
            return matches(id);
        }));
    }

    const id = value && typeof value === 'object' ? value._id : value;
    return matches(id);
};

const populateDocument = async (document, options) => {
    if (!options || typeof options.path !== 'string') return document;
    const path = options.path;
    if (path === 'ordersCount' && document._model.collection === 'users') {
        const Order = models.get('orders');
        if (Order) document.ordersCount = await Order.countDocuments({ user: document._id });
        return document;
    }

    const parts = path.split('.');
    const populateAt = async (target, index, prefix) => {
        if (target == null) return;
        if (Array.isArray(target)) {
            for (const item of target) await populateAt(item, index, prefix);
            return;
        }
        const part = parts[index];
        const relationPath = prefix ? `${prefix}.${part}` : part;
        if (index === parts.length - 1) {
            target[part] = await populateValue(document, relationPath, target[part], options);
            return;
        }
        await populateAt(target[part], index + 1, relationPath);
    };

    await populateAt(document, 0, '');
    return document;
};

const matchesFilterInMemory = (document, filter) => Object.entries(filter || {}).every(([field, expected]) => {
    if (field === '$or') return expected.some((part) => matchesFilterInMemory(document, part));
    if (field === '$and') return expected.every((part) => matchesFilterInMemory(document, part));
    const actual = field.split('.').reduce((value, part) => value == null ? undefined : value[part], document);
    if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
        return Object.entries(expected).every(([operator, value]) => {
            if (operator === '$in') return value.includes(actual);
            if (operator === '$exists') return value ? actual !== undefined : actual === undefined;
            if (operator === '$gt') return actual > value;
            if (operator === '$gte') return actual >= value;
            if (operator === '$lt') return actual < value;
            if (operator === '$lte') return actual <= value;
            return true;
        });
    }
    return String(actual) === String(expected);
});

class Query {
    constructor(model, filter, single = false) {
        this.model = model;
        this.filter = filter || {};
        this.single = single;
        this.sortSpec = null;
        this.offset = 0;
        this.rowLimit = single ? 1 : null;
        this.projection = null;
        this.populateOptions = [];
        this.executed = null;
    }

    sort(spec) { this.sortSpec = spec; return this; }
    skip(count) { this.offset = Math.max(0, Number(count) || 0); return this; }
    limit(count) { this.rowLimit = Math.max(0, Number(count) || 0); return this; }
    select(fields) { this.projection = fields; return this; }
    populate(pathOrOptions, projection) {
        this.populateOptions.push(typeof pathOrOptions === 'string'
            ? { path: pathOrOptions, select: projection }
            : pathOrOptions);
        return this;
    }

    async exec() {
        if (this.executed) return this.executed;
        const values = [this.model.collection];
        const where = compileFilter(this.filter, values);
        let sql = `SELECT d.id, d.data, d.created_at, d.updated_at
                   FROM app_documents d
                   WHERE d.collection = $1 AND (${where})`;

        if (this.sortSpec) {
            const sortParts = Object.entries(this.sortSpec).map(([field, direction]) => {
                const expression = scalarExpression(field, NUMERIC_FIELDS.has(field) ? 0 : undefined);
                return `${expression} ${Number(direction) < 0 ? 'DESC' : 'ASC'} NULLS LAST`;
            });
            if (sortParts.length) sql += ` ORDER BY ${sortParts.join(', ')}`;
        }
        if (this.rowLimit !== null) sql += ` LIMIT ${bind(values, this.rowLimit)}`;
        if (this.offset) sql += ` OFFSET ${bind(values, this.offset)}`;

        const result = await query(sql, values);
        const rows = result.rows.map((row) => {
            const document = new Document(this.model, row);
            const projected = applyProjection(document, this.projection);
            if (projected instanceof Document) return projected;
            const projectedDoc = new Document(this.model, row);
            for (const key of Object.keys(projectedDoc)) {
                if (!Object.prototype.hasOwnProperty.call(projected, key)) delete projectedDoc[key];
            }
            Object.assign(projectedDoc, projected);
            return projectedDoc;
        });

        for (const document of rows) {
            for (const option of this.populateOptions) await populateDocument(document, option);
        }
        this.executed = this.single ? (rows[0] || null) : rows;
        return this.executed;
    }

    then(resolve, reject) { return this.exec().then(resolve, reject); }
    catch(reject) { return this.exec().catch(reject); }
    finally(callback) { return this.exec().finally(callback); }
}

const aggregate = async (model, pipeline) => {
    const values = [model.collection];
    const match = pipeline.find((stage) => stage.$match)?.$match || {};
    const where = compileFilter(match, values);
    const group = pipeline.find((stage) => stage.$group)?.$group;
    if (!group) throw new Error('Aggregate pipeline must include a $group stage');

    const groupSpec = group._id;
    const groupEntries = groupSpec && typeof groupSpec === 'object' && !Array.isArray(groupSpec)
        ? Object.entries(groupSpec)
        : groupSpec === null ? [] : [['value', groupSpec]];
    const groupSql = groupEntries.map(([key, expression], index) => {
        const sql = compileAggregateExpression(expression, values);
        return { key, alias: `g${index}`, sql };
    });
    const accumulators = Object.entries(group)
        .filter(([key]) => key !== '_id')
        .map(([key, expression], index) => {
            if (!expression || typeof expression.$sum === 'undefined') {
                throw new Error(`Unsupported aggregate accumulator: ${key}`);
            }
            return {
                key,
                alias: `a${index}`,
                sql: `SUM(${compileAggregateExpression(expression.$sum, values)})`
            };
        });

    const selections = [
        ...groupSql.map(({ alias, sql }) => `${sql} AS ${alias}`),
        ...accumulators.map(({ alias, sql }) => `${sql} AS ${alias}`)
    ];
    let sql = `SELECT ${selections.length ? selections.join(', ') : 'COUNT(*) AS aggregate_count'}
               FROM app_documents d
               WHERE d.collection = $1 AND (${where})`;
    if (groupSql.length) sql += ` GROUP BY ${groupSql.map(({ alias }) => alias).join(', ')}`;

    const sort = pipeline.find((stage) => stage.$sort)?.$sort;
    if (sort) {
        const sortSql = Object.entries(sort).map(([key, direction]) => {
            const groupField = key.startsWith('_id.')
                ? groupSql.find((item) => item.key === key.slice(4))
                : key === '_id' ? groupSql[0] : null;
            const accumulator = accumulators.find((item) => item.key === key);
            const alias = groupField?.alias || accumulator?.alias;
            if (!alias) throw new Error(`Unsupported aggregate sort field: ${key}`);
            return `${alias} ${Number(direction) < 0 ? 'DESC' : 'ASC'}`;
        });
        if (sortSql.length) sql += ` ORDER BY ${sortSql.join(', ')}`;
    }
    const limit = pipeline.find((stage) => stage.$limit)?.$limit;
    if (limit !== undefined) sql += ` LIMIT ${bind(values, Number(limit))}`;

    const result = await query(sql, values);
    return result.rows.map((row) => {
        const item = {};
        if (groupSpec === null) {
            item._id = null;
        } else if (groupSpec && typeof groupSpec === 'object' && !Array.isArray(groupSpec)) {
            item._id = Object.fromEntries(groupSql.map(({ key, alias }) => [key, row[alias]]));
        } else {
            item._id = row[groupSql[0]?.alias];
        }
        for (const { key, alias } of accumulators) item[key] = Number(row[alias] || 0);
        return item;
    });
};

const compileAggregateExpression = (expression, values) => {
    if (typeof expression === 'number') return String(expression);
    if (typeof expression === 'string' && expression.startsWith('$')) {
        const path = expression.slice(1);
        return scalarExpression(path, NUMERIC_FIELDS.has(path.split('.').pop()) ? 0 : undefined);
    }
    if (expression && typeof expression === 'object') {
        if (expression.$year || expression.$month) {
            const unit = expression.$year ? 'YEAR' : 'MONTH';
            const path = expression.$year || expression.$month;
            const field = scalarExpression(path.replace(/^\$/, ''), undefined);
            return `EXTRACT(${unit} FROM ${field})::int`;
        }
        if (expression.$eq && Array.isArray(expression.$eq)) {
            const left = compileAggregateExpression(expression.$eq[0], values);
            const rightValue = expression.$eq[1];
            return `${left} = ${bind(values, normalizeQueryValue(rightValue))}`;
        }
        if (expression.$cond && Array.isArray(expression.$cond)) {
            const [condition, yes, no] = expression.$cond;
            return `CASE WHEN ${compileAggregateExpression(condition, values)} THEN ${compileAggregateExpression(yes, values)} ELSE ${compileAggregateExpression(no, values)} END`;
        }
    }
    throw new Error('Unsupported aggregate expression');
};

const createModel = (config) => {
    const model = {
        collection: config.collection,
        config,
        find(filter = {}) { return new Query(model, filter); },
        findOne(filter = {}) { return new Query(model, filter, true); },
        findById(id) { return new Query(model, { _id: String(id) }, true); },
        findByIdAndUpdate(id, updates, options = {}) {
            return (async () => {
                const document = await model.findById(id);
                if (!document) return null;
                const previous = new Document(model, { id: document._id, data: document.toObject() });
                for (const [key, value] of Object.entries(updates || {})) {
                    if (value !== undefined) document[key] = value;
                }
                await document.save();
                return options.new ? document : previous;
            })();
        },
        findByIdAndDelete(id) {
            return (async () => {
                const document = await model.findById(id);
                if (document) await query('DELETE FROM app_documents WHERE collection = $1 AND id = $2::uuid', [model.collection, document._id]);
                return document;
            })();
        },
        async create(values = {}) {
            const data = { ...clone(config.defaults || {}), ...clone(values) };
            const document = new Document(model, { id: randomUUID(), data });
            document._persisted = false;
            await document.save();
            return document;
        },
        async insertMany(records = []) {
            const inserted = [];
            for (const record of records) inserted.push(await model.create(record));
            return inserted;
        },
        async deleteOne(filter = {}) {
            const document = await model.findOne(filter);
            if (document) await query('DELETE FROM app_documents WHERE collection = $1 AND id = $2::uuid', [model.collection, document._id]);
            return { deletedCount: document ? 1 : 0 };
        },
        async deleteMany(filter = {}) {
            const values = [model.collection];
            const where = compileFilter(filter, values);
            const result = await query(`DELETE FROM app_documents d WHERE d.collection = $1 AND (${where})`, values);
            return { deletedCount: result.rowCount };
        },
        async countDocuments(filter = {}) {
            const values = [model.collection];
            const where = compileFilter(filter, values);
            const result = await query(`SELECT COUNT(*)::int AS count FROM app_documents d WHERE d.collection = $1 AND (${where})`, values);
            return result.rows[0].count;
        },
        async exists(filter = {}) {
            const document = await model.findOne(filter).select('_id');
            return document ? { _id: document._id } : null;
        },
        aggregate(pipeline = []) { return aggregate(model, pipeline); },
        async populate(document, options) { return populateDocument(document, options); }
    };
    for (const [name, method] of Object.entries(config.statics || {})) {
        model[name] = method.bind(model);
    }
    models.set(config.collection, model);
    return model;
};

module.exports = {
    createModel,
    compileFilter,
    normalizeReferences
};
