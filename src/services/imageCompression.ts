import imageCompression from 'browser-image-compression';

/**
 * Compress a single image file
 * Uses lossless compression to maintain quality while reducing file size
 * @param file - Image file to compress
 * @returns Compressed image file
 */
export async function compressImage(file: File): Promise<File> {
  const options = {
    maxSizeMB: 1, // Max file size 1MB
    maxWidthOrHeight: 1920, // Max dimension
    useWebWorker: true,
    fileType: 'image/jpeg' as const, // Convert to JPEG
    initialQuality: 0.85, // High quality (85%)
  };

  try {
    const compressedFile = await imageCompression(file, options);

    // Return file with original name
    return new File([compressedFile], file.name, {
      type: compressedFile.type,
      lastModified: Date.now(),
    });
  } catch (error) {
    console.error('Compression failed:', error);
    // Return original file if compression fails
    return file;
  }
}

/**
 * Compress multiple images
 * @param files - Array of image files
 * @returns Array of compressed files
 */
export async function compressMultipleImages(files: File[]): Promise<File[]> {
  return Promise.all(files.map(file => compressImage(file)));
}

/**
 * Validate image file
 * @param file - File to validate
 * @param maxSizeMB - Maximum file size in MB (default: 5)
 * @returns Validation result
 */
export function validateImage(file: File, maxSizeMB: number = 5): {
  valid: boolean;
  error?: string;
} {
  // Check file type
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!validTypes.includes(file.type)) {
    return {
      valid: false,
      error: 'Only JPEG, PNG, and WebP images are allowed',
    };
  }

  // Check file size
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `File size must be less than ${maxSizeMB}MB`,
    };
  }

  return { valid: true };
}

/**
 * Validate multiple images
 * @param files - Array of files
 * @param maxFiles - Maximum number of files (default: 4)
 * @param maxSizeMB - Maximum file size in MB
 * @returns Validation result
 */
export function validateMultipleImages(
  files: File[],
  maxFiles: number = 4,
  maxSizeMB: number = 5
): {
  valid: boolean;
  error?: string;
} {
  // Check file count
  if (files.length > maxFiles) {
    return {
      valid: false,
      error: `Maximum ${maxFiles} images allowed`,
    };
  }

  // Validate each file
  for (const file of files) {
    const validation = validateImage(file, maxSizeMB);
    if (!validation.valid) {
      return validation;
    }
  }

  return { valid: true };
}
