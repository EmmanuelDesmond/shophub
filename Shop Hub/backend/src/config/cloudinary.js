const cloudinary = require('cloudinary').v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dwjpb6tnm',
    api_key: process.env.CLOUDINARY_API_KEY || '538296738846144',
    api_secret: process.env.CLOUDINARY_API_SECRET || '6QiEUt9g5RKmIS_fC1wwY5fI10E',
    secure: true
});

module.exports = cloudinary;
