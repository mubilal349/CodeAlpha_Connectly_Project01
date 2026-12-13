import cloudinary from "../config/cloudinary.js";

const uploadToCloudinary = (
  fileBuffer,
  folder = "connectly/avatars",
  options = {},
) => {
  return new Promise((resolve, reject) => {
    const isPostImage = folder === "connectly/posts";

    const resourceType = options.resourceType || "image";

    const uploadOptions = {
      folder,
      resource_type: resourceType,
    };

    // Preserve existing avatar transformations.
    // Post images remain uploaded without transformations.
    if (resourceType === "image" && !isPostImage) {
      uploadOptions.transformation = [
        { width: 500, height: 500, crop: "fill", gravity: "face" },
        { quality: "auto", fetch_format: "auto" },
      ];
    }

    // Raw files need a filename with its extension.
    if (resourceType === "raw" && options.publicId) {
      uploadOptions.public_id = options.publicId;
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
          resourceType: result.resource_type,
          format: result.format || "",
          bytes: result.bytes,
        });
      },
    );

    uploadStream.end(fileBuffer);
  });
};

export default uploadToCloudinary;
