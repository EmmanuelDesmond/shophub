# Image Upload Troubleshooting Guide

## Problem
Product images show success message on upload but don't appear on Home/Shop pages.

## Root Causes to Check

### 1. ✅ Backend Logging (Added)
Enhanced error handling and logging has been added to:
- `uploadImageToCloudinary()` - Now logs upload progress and errors
- `createProduct()` - Now logs product creation and image URL verification

**Check backend console logs when uploading:**
```
npm run dev
```

Look for messages like:
- "Starting image upload to Cloudinary..."
- "Image uploaded successfully to Cloudinary: [URL]"
- "Product created successfully: { id, name, image, isActive }"

### 2. Verify Cloudinary Credentials

**File:** `backend/.env`

Check that these are set:
```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

⚠️ **Important:** Production image uploads require all three Cloudinary environment variables. Do not store credentials in source control.

### 3. Check Frontend Console

When uploading, open DevTools (F12) → Console tab

Look for:
- Upload error messages
- Network tab: Check POST to `/api/products` returns 201 status
- Response body contains `success: true` and product with `image` field

### 4. Database Verification

After uploading, check the Supabase-backed product record:
- Product should have `image` field with Cloudinary URL (starts with `https://res.cloudinary.com/...`)
- `isActive` should be `true`
- Image array should contain the secure URL

### 5. Fix: Updated Frontend Error Handling

**What changed:**
- Better error message display
- Image requirement validation
- Console logging of products after fetch
- 1 second delay after upload to ensure backend processes it

**What to look for in console:**
```javascript
"Vendor products fetched: [...]"
"Product: [name], Image: [url]"
```

### 6. Cloudinary URL Format

Valid Cloudinary URL format:
```
https://res.cloudinary.com/{cloud_name}/image/upload/v{version}/{public_id}.{format}
```

Example:
```
https://res.cloudinary.com/dwjpb6tnm/image/upload/v1719408534/shop_hub/products/product-1234567-image.jpg
```

## Quick Diagnostic Steps

1. **Run Backend in Dev Mode:**
   ```bash
   cd backend
   npm run dev
   ```

2. **Try Uploading a Test Product:**
   - Go to Vendor Dashboard
   - Fill in product details
   - Select a small test image (< 5MB)
   - Click "Create Product"

3. **Check Backend Logs:**
   - Look for "Image uploaded successfully to Cloudinary"
   - If you see an error, note the message

4. **Check Frontend Console:**
   - Open DevTools (F12)
   - Check Console and Network tabs
   - Look for error messages or failed requests

5. **Verify in Database:**
   - Check product was created with correct image URL
   - Confirm `isActive: true`

## Common Issues & Solutions

### Issue: "Image upload failed: Cloudinary upload returned no secure_url"
**Cause:** Cloudinary is returning invalid response
**Solution:** 
- Verify credentials in `.env`
- Check Cloudinary account is active
- Check network connectivity to Cloudinary

### Issue: Product appears in Vendor Dashboard but not on Shop page
**Cause:** `isActive` flag is false or image URL is missing
**Solution:**
- Check backend logs for product creation details
- Verify `isActive: true` in database
- Confirm image URL is valid Cloudinary URL

### Issue: Image URL shows in database but doesn't display on website
**Cause:** Image resolution issue or CORS problem
**Solution:**
- Check URL is valid (can open in new tab)
- Verify CSP headers allow Cloudinary: ✅ Already configured
- Check `resolveImageUrl()` helper function

### Issue: Upload times out
**Cause:** Image file too large or network slow
**Solution:**
- Max file size: 5MB (enforced in `upload.js`)
- Check file size before uploading
- Try smaller test image first

## Testing Cloudinary Connection

Create a test file `test-cloudinary.js`:

```javascript
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
});

// Test connection
cloudinary.api.resources({ max_results: 1 }, (error, result) => {
    if (error) {
        console.error('❌ Cloudinary connection failed:', error);
    } else {
        console.log('✅ Cloudinary connection successful');
        console.log('Cloud name:', cloudinary.config().cloud_name);
    }
});
```

Run: `node test-cloudinary.js`

## Files Modified

1. **Backend Controller:** `backend/src/controllers/productController.js`
   - Enhanced `uploadImageToCloudinary()` with error handling
   - Added logging to `createProduct()`

2. **Frontend Component:** `src/pages/VendorDashboard.tsx`
   - Better error handling and display
   - Enhanced console logging
   - Image requirement validation

## Next Steps

1. Run the backend in dev mode and upload a test product
2. Check both backend console and browser DevTools console
3. Verify the image appears in the vendor dashboard AND on the Shop page
4. If still failing, share the console error messages for further debugging

## Verification Checklist

- [ ] Backend running with `npm run dev`
- [ ] No errors in backend console during upload
- [ ] Browser console shows "Vendor products fetched" with image URLs
- [ ] Product appears in Vendor Dashboard
- [ ] Product image visible on Shop/Home pages
- [ ] Cloudinary URL is valid (can open in new tab)
- [ ] `isActive: true` in database
