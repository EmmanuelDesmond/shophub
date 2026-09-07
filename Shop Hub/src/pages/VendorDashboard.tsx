import React, { useState } from 'react';
import { FaBoxOpen, FaCamera, FaChartLine, FaCheckCircle, FaCloudUploadAlt, FaExclamationTriangle, FaPlus, FaStore, FaTrash, FaWallet } from 'react-icons/fa';
import { useUserStore } from '@/store/index';
import Button from '@/components/Button';
import { formatPrice, resolveImageUrl } from '@/utils/helpers';

const VendorDashboard: React.FC = () => {
    const { currentUser } = useUserStore();
    const [vendorProducts, setVendorProducts] = useState<any[]>([]);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        category: '',
        stock: '',
        image: null as File | null
    });
    const [imagePreview, setImagePreview] = useState<string>('');
    const [restockValues, setRestockValues] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(false);
    const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const parseResponse = async (response: Response) => {
        const rawBody = await response.text();
        try {
            return rawBody ? JSON.parse(rawBody) : {};
        } catch {
            return { message: rawBody };
        }
    };

    // Check if user is vendor
    if (!currentUser || String(currentUser.role).toUpperCase() !== 'VENDOR') {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
                    <p className="text-gray-600">You need to be a vendor to access this page.</p>
                </div>
            </div>
        );
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setSuccess('');

        try {
            if (!formData.image) {
                setError('Please select an image to upload');
                setIsLoading(false);
                return;
            }

            const formDataToSend = new FormData();
            formDataToSend.append('name', formData.name);
            formDataToSend.append('description', formData.description);
            formDataToSend.append('price', formData.price);
            formDataToSend.append('category', formData.category);
            formDataToSend.append('stock', formData.stock);

            // Append single image
            formDataToSend.append('image', formData.image);

            const token = localStorage.getItem('shopHub_token');
            const response = await fetch('http://localhost:5000/api/products', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formDataToSend,
            });

            const data = await parseResponse(response);

            if (!response.ok) {
                const errorMsg = data.message || data.error || 'Failed to create product';
                console.error('Upload error:', errorMsg, data);
                throw new Error(errorMsg);
            }

            setSuccess('Product created successfully! Your image has been uploaded to Cloudinary.');
            
            // Reset form and clear previews
            setFormData({
                name: '',
                description: '',
                price: '',
                category: '',
                stock: '',
                image: null
            });
            setImagePreview('');
            
            // Wait a moment before fetching to ensure backend processed it
            setTimeout(() => {
                fetchVendorProducts();
            }, 1000);
        } catch (err: any) {
            console.error('Full error:', err);
            setError(err.message || 'An error occurred during upload. Check browser console for details.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const fetchVendorProducts = async () => {
        if (!currentUser) return;
        try {
            const token = localStorage.getItem('shopHub_token');
            const response = await fetch('http://localhost:5000/api/products/vendor', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            const data = await parseResponse(response);
            if (response.ok) {
                console.log('Vendor products fetched:', data.data);
                data.data?.forEach((product: any) => {
                    console.log(`Product: ${product.name}, Image: ${product.image}`);
                });
                setVendorProducts(data.data || []);
            } else {
                console.error('Failed to fetch vendor products:', data);
            }
        } catch (err) {
            console.error('Failed to load vendor products', err);
        }
    };

    const handleRestockChange = (productId: string, stock: string) => {
        setRestockValues(prev => ({
            ...prev,
            [productId]: stock
        }));
    };

    const handleUpdateStock = async (productId: string) => {
        const stockValue = restockValues[productId];
        if (stockValue === undefined || stockValue === null || stockValue.toString().trim() === '') {
            setError('Please enter a stock quantity');
            return;
        }

        const parsedStock = parseInt(stockValue, 10);
        if (isNaN(parsedStock) || parsedStock < 0) {
            setError('Please enter a valid non-negative stock quantity');
            return;
        }

        try {
            setIsLoading(true);
            setError('');
            const token = localStorage.getItem('shopHub_token');
            const response = await fetch(`http://localhost:5000/api/products/${productId}/stock`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ stock: parsedStock })
            });
            const data = await parseResponse(response);
            if (!response.ok) {
                throw new Error(data.message || 'Failed to update stock');
            }

            setSuccess('Stock updated successfully');
            setRestockValues(prev => ({ ...prev, [productId]: '' }));
            fetchVendorProducts();
        } catch (err: any) {
            setError(err.message || 'An error occurred');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteProduct = async (productId: string, productName: string) => {
        if (!window.confirm(`Delete "${productName}" and its uploaded image? Customers will no longer see it.`)) return;

        try {
            setDeletingProductId(productId);
            setError('');
            setSuccess('');
            const token = localStorage.getItem('shopHub_token');
            const response = await fetch(`http://localhost:5000/api/products/${productId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await parseResponse(response);
            if (!response.ok) throw new Error(data.message || 'Failed to delete product');

            setVendorProducts((products) => products.filter((product) => (product._id || product.id) !== productId));
            setSuccess('Product and uploaded image deleted successfully.');
        } catch (err: any) {
            setError(err.message || 'Failed to delete product');
        } finally {
            setDeletingProductId(null);
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        if (file) {
            setFormData({
                ...formData,
                image: file
            });
            setImagePreview(URL.createObjectURL(file));
        }
    };

    React.useEffect(() => {
        return () => {
            if (imagePreview) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    React.useEffect(() => {
        fetchVendorProducts();
    }, [currentUser]);

    const lowStockCount = vendorProducts.filter((product) => product.stock > 0 && product.stock <= 5).length;
    const outOfStockCount = vendorProducts.filter((product) => product.stock === 0).length;
    const inventoryValue = vendorProducts.reduce((total, product) => total + ((product.price || 0) * (product.stock || 0)), 0);
    const vendorNavigation = ['Overview', 'Products', 'Add Product', 'Orders', 'Inventory', 'Sales', 'Earnings', 'Payouts', 'Reviews', 'Store Settings'];

    return (
        <div className="min-h-screen bg-[#f4f6f8] px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
                    <div><p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[#e56b45]">Seller workspace</p><h1 className="text-3xl font-black tracking-tight md:text-4xl">Good morning, {currentUser.name.split(' ')[0]}</h1><p className="mt-2 text-slate-500">Keep your store sharp. Here is today&apos;s snapshot.</p></div>
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#10231f] text-[#c1ff55]"><FaStore /></span><div><p className="font-bold">Your storefront</p><p className="text-xs text-slate-500">Live and visible to shoppers</p></div><FaCheckCircle className="ml-3 text-emerald-500" /></div>
                </div>

                {error && <div className="mb-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700"><FaExclamationTriangle />{error}</div>}
                {success && <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-700"><FaCheckCircle />{success}</div>}

                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[{ label: 'Live products', value: vendorProducts.length, icon: FaBoxOpen, tone: 'bg-orange-50 text-[#e56b45]' }, { label: 'Inventory value', value: formatPrice(inventoryValue), icon: FaWallet, tone: 'bg-lime-50 text-lime-700' }, { label: 'Low stock', value: lowStockCount, icon: FaExclamationTriangle, tone: 'bg-amber-50 text-amber-700' }, { label: 'Out of stock', value: outOfStockCount, icon: FaChartLine, tone: 'bg-red-50 text-red-600' }].map(({ label, value, icon: Icon, tone }) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon /></span><span className="text-xs font-bold text-emerald-600">Live</span></div><p className="mt-5 text-2xl font-black tracking-tight">{value}</p><p className="mt-1 text-sm text-slate-500">{label}</p></div>)}
                </div>

                <div className="mb-8 flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">{vendorNavigation.map((item, index) => <button key={item} type="button" className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${index === 0 || item === 'Products' || item === 'Add Product' ? 'bg-[#10231f] text-[#c1ff55]' : 'text-slate-500 hover:bg-slate-50 hover:text-[#e56b45]'}`}>{item}</button>)}</div>

                <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                        <div className="mb-7 flex items-start justify-between"><div><h2 className="text-xl font-black">Add a product</h2><p className="mt-1 text-sm text-slate-500">Make it easy for customers to say yes.</p></div><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10231f] text-[#c1ff55]"><FaPlus /></span></div>
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div><label htmlFor="name" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Product name *</label><input type="text" id="name" name="name" value={formData.name} onChange={handleChange} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100" placeholder="e.g. Studio Wireless Headphones" /></div>
                            <div><label htmlFor="description" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Description *</label><textarea id="description" name="description" value={formData.description} onChange={handleChange} required rows={3} className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100" placeholder="Tell shoppers what makes this product worth choosing" /></div>
                            <div className="grid grid-cols-2 gap-4"><div><label htmlFor="price" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Price (NGN) *</label><input type="number" id="price" name="price" value={formData.price} onChange={handleChange} required min="0" step="1" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100" placeholder="0" /></div><div><label htmlFor="stock" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Available stock *</label><input type="number" id="stock" name="stock" value={formData.stock} onChange={handleChange} required min="0" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100" placeholder="0" /></div></div>
                            <div><label htmlFor="category" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Category *</label><select id="category" name="category" value={formData.category} onChange={handleChange} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100"><option value="">Select a category</option><option value="Electronics">Electronics</option><option value="Fashion">Fashion</option><option value="Home & Furniture">Home & Furniture</option><option value="Beauty & Personal Care">Beauty & Personal Care</option><option value="Sports & Outdoors">Sports & Outdoors</option><option value="Gaming">Gaming</option></select></div>
                            <div><label htmlFor="image" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Product image *</label><label htmlFor="image" className="group relative flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 text-center transition hover:border-[#e56b45] hover:bg-orange-50">{imagePreview ? <img src={imagePreview} alt="Selected product" className="absolute inset-0 h-full w-full object-cover" /> : <><FaCloudUploadAlt className="mb-3 text-3xl text-[#e56b45] transition group-hover:scale-110" /><span className="text-sm font-bold">Drop your image here</span><span className="mt-1 text-xs text-slate-400">JPG, PNG or GIF</span></>}<input type="file" id="image" name="image" onChange={handleImageChange} accept="image/*" required={!imagePreview} className="sr-only" /></label></div>
                            <Button type="submit" disabled={isLoading} className="w-full rounded-xl bg-[#e56b45] py-3 hover:bg-[#cf5734]">{isLoading ? 'Publishing product...' : 'Publish product'}</Button>
                        </form>
                    </section>

                    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"><div className="mb-7 flex items-end justify-between gap-4"><div><h2 className="text-xl font-black">Your inventory</h2><p className="mt-1 text-sm text-slate-500">Manage stock and keep your best sellers available.</p></div><FaCamera className="text-xl text-slate-300" /></div>{vendorProducts.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-16 text-center"><FaBoxOpen className="mx-auto mb-4 text-3xl text-slate-300" /><p className="font-bold">Your inventory is empty</p><p className="mt-1 text-sm text-slate-500">Publish your first product to start selling.</p></div> : <div className="space-y-3">{vendorProducts.map(product => { const productId = product._id || product.id; const productImage = resolveImageUrl(product.image || (Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : '')); const stockStatus = product.stock === 0 ? 'Out of stock' : product.stock <= 5 ? 'Low stock' : 'In stock'; const statusClass = product.stock === 0 ? 'bg-red-50 text-red-600' : product.stock <= 5 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'; return <div key={productId} className="flex flex-col gap-4 rounded-2xl border border-slate-100 p-3 transition hover:border-slate-300 hover:shadow-sm sm:flex-row sm:items-center"><div className="flex min-w-0 flex-1 items-center gap-3"><div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100"><img src={productImage || '/placeholder-product.svg'} alt={product.name} className="h-full w-full object-cover" /></div><div className="min-w-0"><p className="truncate font-bold">{product.name}</p><p className="mt-1 text-xs text-slate-500">{formatPrice(product.price || 0)} · {product.stock} units</p><span className={`mt-2 inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${statusClass}`}>{stockStatus}</span></div></div><div className="flex items-center gap-2 sm:justify-end"><label className="sr-only" htmlFor={`restock-${productId}`}>Stock quantity</label><input id={`restock-${productId}`} type="number" min="0" value={restockValues[productId] ?? product.stock.toString()} onChange={(e) => handleRestockChange(productId, e.target.value)} className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#e56b45]" /><Button type="button" variant="primary" onClick={() => handleUpdateStock(productId)} disabled={isLoading} className="rounded-xl px-3 py-2 text-xs">Save</Button><button type="button" aria-label={`Delete ${product.name}`} onClick={() => handleDeleteProduct(productId, product.name)} disabled={isLoading || deletingProductId === productId} className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-100 text-red-500 transition hover:bg-red-50 disabled:opacity-50"><FaTrash size={13} /></button></div></div>; })}</div>}</section>
                </div>
            </div>
        </div>
    );
};

export default VendorDashboard;