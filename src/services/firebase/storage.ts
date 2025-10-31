import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '@config/firebase';
import { compressImage } from '@services/imageCompression';

/**
 * Upload a single image to Firebase Storage
 * @param file - Image file to upload
 * @param path - Storage path (e.g., 'posts/user123/image.jpg')
 * @param compress - Whether to compress before upload (default: true)
 * @returns Download URL of uploaded image
 */
export const uploadImage = async (
  file: File,
  path: string,
  compress: boolean = true
): Promise<string> => {
  try {
    // Compress image if enabled
    const fileToUpload = compress ? await compressImage(file) : file;

    // Create storage reference
    const storageRef = ref(storage, path);

    // Upload file
    const snapshot = await uploadBytes(storageRef, fileToUpload);

    // Get download URL
    const downloadURL = await getDownloadURL(snapshot.ref);

    return downloadURL;
  } catch (error) {
    console.error('Upload error:', error);
    throw error;
  }
};

/**
 * Upload multiple images
 * @param files - Array of image files
 * @param basePath - Base storage path
 * @param compress - Whether to compress before upload
 * @returns Array of download URLs
 */
export const uploadMultipleImages = async (
  files: File[],
  basePath: string,
  compress: boolean = true
): Promise<string[]> => {
  const uploadPromises = files.map((file, index) => {
    const timestamp = Date.now();
    const fileName = `${timestamp}_${index}_${file.name}`;
    const path = `${basePath}/${fileName}`;
    return uploadImage(file, path, compress);
  });

  return Promise.all(uploadPromises);
};

/**
 * Delete an image from storage
 * @param url - Download URL of the image to delete
 */
export const deleteImage = async (url: string): Promise<void> => {
  try {
    const storageRef = ref(storage, url);
    await deleteObject(storageRef);
  } catch (error) {
    console.error('Delete error:', error);
    throw error;
  }
};

/**
 * Delete multiple images
 * @param urls - Array of download URLs
 */
export const deleteMultipleImages = async (urls: string[]): Promise<void> => {
  const deletePromises = urls.map(url => deleteImage(url));
  await Promise.all(deletePromises);
};

/**
 * Upload post images
 * @param userId - User ID
 * @param files - Image files
 * @returns Array of download URLs
 */
export const uploadPostImages = async (
  userId: string,
  files: File[]
): Promise<string[]> => {
  const basePath = `posts/${userId}`;
  return uploadMultipleImages(files, basePath);
};

/**
 * Upload marketplace listing images
 * @param userId - Seller ID
 * @param files - Image files
 * @returns Array of download URLs
 */
export const uploadListingImages = async (
  userId: string,
  files: File[]
): Promise<string[]> => {
  const basePath = `marketplace/${userId}`;
  return uploadMultipleImages(files, basePath);
};

/**
 * Upload profile photo
 * @param userId - User ID
 * @param file - Image file
 * @returns Download URL
 */
export const uploadProfilePhoto = async (
  userId: string,
  file: File
): Promise<string> => {
  const path = `profiles/${userId}/photo_${Date.now()}.jpg`;
  return uploadImage(file, path);
};

/**
 * Upload business document (PDF or image)
 * @param businessId - Business ID
 * @param file - Document file
 * @param documentType - Type of document (gst, aadhar, etc.)
 * @returns Download URL
 */
export const uploadBusinessDocument = async (
  businessId: string,
  file: File,
  documentType: string
): Promise<string> => {
  try {
    const timestamp = Date.now();
    const fileExtension = file.name.split('.').pop();
    const fileName = `${documentType}_${timestamp}.${fileExtension}`;
    const path = `businesses/${businessId}/documents/${fileName}`;

    // For PDFs, don't compress; for images, compress
    const shouldCompress = file.type.startsWith('image/');

    const storageRef = ref(storage, path);
    const fileToUpload = shouldCompress ? await compressImage(file) : file;
    const snapshot = await uploadBytes(storageRef, fileToUpload);
    const downloadURL = await getDownloadURL(snapshot.ref);

    return downloadURL;
  } catch (error) {
    console.error('Document upload error:', error);
    throw error;
  }
};

/**
 * Upload business product images
 * @param businessId - Business ID
 * @param files - Image files
 * @returns Array of download URLs
 */
export const uploadProductImages = async (
  businessId: string,
  productId: string,
  files: File[]
): Promise<string[]> => {
  // Store images in a path like: businesses/BUSINESS_ID/products/PRODUCT_ID/image_name.jpg
  const basePath = `businesses/${businessId}/products/${productId}`;
  return uploadMultipleImages(files, basePath);
};


export const uploadServiceImages = async (
  businessId: string,
  serviceId: string,
  files: File[]
): Promise<string[]> => {
  // Store images in a path like: businesses/BUSINESS_ID/products/PRODUCT_ID/image_name.jpg
  const basePath = `businesses/${businessId}/services/${serviceId}`;
  return uploadMultipleImages(files, basePath);
};

/**
 * Upload a single video to Firebase Storage
 * @param file - Video file to upload
 * @param path - Storage path (e.g., 'posts/user123/video.mp4')
 * @returns Download URL of uploaded video
 */
export const uploadVideo = async (
  file: File,
  path: string
): Promise<string> => {
  try {
    // Create storage reference
    const storageRef = ref(storage, path);

    // Upload file (no compression for videos)
    const snapshot = await uploadBytes(storageRef, file);

    // Get download URL
    const downloadURL = await getDownloadURL(snapshot.ref);

    return downloadURL;
  } catch (error) {
    console.error('Video upload error:', error);
    throw error;
  }
};

/**
 * Upload post video
 * @param userId - User ID
 * @param file - Video file
 * @returns Download URL
 */
export const uploadPostVideo = async (
  userId: string,
  file: File
): Promise<string> => {
  const timestamp = Date.now();
  const fileName = `video_${timestamp}_${file.name}`;
  const path = `posts/${userId}/${fileName}`;
  return uploadVideo(file, path);
};
