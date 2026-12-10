// Picture upload setup (multer), shared by the admin routes.
// Uploaded pictures are saved into the "uploads" folder with a unique name.
// Only JPG, PNG and WebP up to 5 MB are accepted.

const multer = require("multer");
const path = require("path");

const extensions = [".jpg", ".jpeg", ".png", ".webp"];
const mimeTypes = ["image/jpeg", "image/png", "image/webp"];

const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + Math.round(Math.random() * 1e6) + path.extname(file.originalname).toLowerCase());
  },
});

function fileFilter(req, file, cb) {
  const extension = path.extname(file.originalname).toLowerCase();
  if (extensions.includes(extension) && mimeTypes.includes(file.mimetype)) return cb(null, true);

  const error = new Error("Only JPG, PNG and WebP pictures are allowed");
  error.code = "BAD_IMAGE";
  cb(error);
}

module.exports = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
