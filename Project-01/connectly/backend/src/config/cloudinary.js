import { v2 as cloudinary } from "cloudinary";

const config = {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
};

console.log("Cloudinary initialization:", {
  cloudName: Boolean(config.cloud_name),
  apiKey: Boolean(config.api_key),
  apiSecret: Boolean(config.api_secret),
});

cloudinary.config(config);

export default cloudinary;
