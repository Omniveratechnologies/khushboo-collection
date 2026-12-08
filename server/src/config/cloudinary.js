import { v2 as cloudinary } from "cloudinary";

export function configureCloudinary({
  url,
  cloudName,
  apiKey,
  apiSecret,
}) {
  if (cloudName || apiKey || apiSecret) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret || "",
      secure: true,
    });
    return;
  }

  if (!url) return;

  let credentials;
  try {
    credentials = new URL(url);
  } catch {
    throw new Error("CLOUDINARY_URL is not a valid Cloudinary URL.");
  }
  if (credentials.protocol !== "cloudinary:") {
    throw new Error("CLOUDINARY_URL must use the cloudinary:// scheme.");
  }

  cloudinary.config({
    cloud_name: credentials.hostname,
    api_key: credentials.username,
    api_secret: decodeURIComponent(credentials.password),
    secure: true,
  });
}

export function isCloudinaryConfigured() {
  const { cloud_name, api_key, api_secret } = cloudinary.config();
  const secret = api_secret?.trim() || "";
  return Boolean(
    cloud_name &&
      api_key &&
      secret.length >= 20 &&
      !/[*<>]/.test(secret) &&
      !/your_api_secret|your_cloudinary|replace[-_ ]with/i.test(secret),
  );
}
