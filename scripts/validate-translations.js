/**
 * Translation Validation Script (Clean Version)
 * Ensures all translation keys exist in English & Kannada JSON
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOCALES_DIR = path.resolve(__dirname, '../src/locales');
const ENGLISH_FILE = path.join(LOCALES_DIR, 'english.json');
const KANNADA_FILE = path.join(LOCALES_DIR, 'kannada.json');

/**
 * Recursively get all keys from nested object
 */
function getAllKeys(obj, prefix = '') {
  const keys = [];

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      keys.push(...getAllKeys(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

/**
 * Get nested value using dot notation
 */
function getNestedValue(obj, path) {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

function validateTranslations() {
  try {
    const englishData = JSON.parse(fs.readFileSync(ENGLISH_FILE, 'utf-8'));
    const kannadaData = JSON.parse(fs.readFileSync(KANNADA_FILE, 'utf-8'));

    const englishKeys = getAllKeys(englishData);
    const kannadaKeys = getAllKeys(kannadaData);

    const missingInKannada = englishKeys.filter(
      key => !kannadaKeys.includes(key)
    );

    const extraInKannada = kannadaKeys.filter(
      key => !englishKeys.includes(key)
    );

    const emptyInEnglish = englishKeys.filter(
      key => {
        const value = getNestedValue(englishData, key);
        return !value || value.trim() === '';
      }
    );

    const emptyInKannada = kannadaKeys.filter(
      key => {
        const value = getNestedValue(kannadaData, key);
        return !value || value.trim() === '';
      }
    );

    const hasErrors =
      missingInKannada.length > 0 ||
      emptyInEnglish.length > 0 ||
      emptyInKannada.length > 0;

    if (hasErrors) {
      process.exit(1); // Fail commit
    }

    process.exit(0); // Success
  } catch {
    process.exit(1);
  }
}

// Execute validation
validateTranslations();
