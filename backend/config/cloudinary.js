const { v2: cloudinary } = require('cloudinary');

const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
};

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const uploadImageToCloudinary = async (imageData, folder = 'bookswap/books') => {
  if (!imageData) return '';
  if (!isCloudinaryConfigured()) {
    return imageData;
  }
  const result = await cloudinary.uploader.upload(imageData, {
    folder,
    resource_type: 'image',
    transformation: [{ width: 900, height: 900, crop: 'limit', quality: 'auto' }],
  });
  return result.secure_url;
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadImageToCloudinary,
};
