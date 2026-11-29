import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "dellsmpan",
  api_key: process.env.CLOUDINARY_API_KEY || "664731674297596",
  api_secret: process.env.CLOUDINARY_API_SECRET || "gGdBSxcS1Ls9V2O2YhieKDC8dxQ",
  secure: true,
});

export default cloudinary;
