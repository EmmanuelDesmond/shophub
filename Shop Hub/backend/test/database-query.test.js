const test = require('node:test');
const assert = require('node:assert/strict');
const { compileFilter, normalizeReferences } = require('../src/db/documentModel');

test('compiles case-insensitive regex filters with bound parameters', () => {
    const values = [];
    const sql = compileFilter({ category: { $regex: '^Electronics$', $options: 'i' } }, values);

    assert.match(sql, /~\* \$1/);
    assert.deepEqual(values, ['^Electronics$']);
});

test('compiles filters over embedded order item arrays', () => {
    const values = [];
    const sql = compileFilter({ 'items.vendor': { $in: ['vendor-id'] } }, values);

    assert.match(sql, /jsonb_array_elements/);
    assert.match(sql, /IN \(\$1\)/);
    assert.deepEqual(values, ['vendor-id']);
});

test('keeps user-supplied values out of generated SQL', () => {
    const values = [];
    const hostileValue = `x' OR TRUE --`;
    const sql = compileFilter({ email: hostileValue }, values);

    assert.equal(sql.includes(hostileValue), false);
    assert.deepEqual(values, [hostileValue]);
});

test('stores populated relations as reference IDs rather than nested user documents', () => {
    const document = {
        reviews: [{ user: { _id: 'user-id', name: 'Private User Data' } }],
        items: [{ product: { _id: 'product-id', name: 'Product' }, vendor: 'vendor-id' }]
    };

    normalizeReferences(document, {
        'reviews.user': 'users',
        'items.product': 'products',
        'items.vendor': 'users'
    });

    assert.deepEqual(document, {
        reviews: [{ user: 'user-id' }],
        items: [{ product: 'product-id', vendor: 'vendor-id' }]
    });
});
