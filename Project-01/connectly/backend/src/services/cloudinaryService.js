import cloudinary from "../config/cloudinary.js";

const uploadToCloudinary = (fileBuffer, folder = "connectly/avatars") => {
  return new Promise((resolve, reject) => {
    const isPostImage = folder === "connectly/posts";

    const uploadOptions = {
      folder,
      resource_type: "image",
    };

    // Keep the existing avatar transformation.
    // Temporarily upload post images without transformations.
    if (!isPostImage) {
      uploadOptions.transformation = [
        { width: 500, height: 500, crop: "fill", gravity: "face" },
        { quality: "auto", fetch_format: "auto" },
      ];
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          console.error("Cloudinary Upload Error:", error);
          return reject(error);
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    uploadStream.end(fileBuffer);
  });
};

export default uploadToCloudinary;
