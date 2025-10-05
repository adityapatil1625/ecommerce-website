# Theme Customization Guide

This guide explains how to customize colors and styling across the entire application.

## Updating Brand Colors

All brand colors are centralized in the Tailwind configuration file. To update the theme:

### 1. Edit tailwind.config.js

```js
// tailwind.config.js
export default {
  theme: {
    extend: {
      colors: {
        primary: {
          light: '#3B82F6',    // 👈 Change this for lighter primary
          DEFAULT: '#1E3A8A',  // 👈 Change this for main primary color
          dark: '#1E40AF',     // 👈 Change this for darker primary (hovers)
        },
        accent: {
          light: '#34D399',    // 👈 Change this for lighter accent
          DEFAULT: '#10B981',  // 👈 Change this for main accent color
          dark: '#059669',     // 👈 Change this for darker accent
        },
      },
    },
  },
}
```

### 2. Update Safelist (if adding new color variants)

If you add new color shades (e.g., `primary-lighter`), add them to the safelist:

```js
safelist: [
  'bg-primary',
  'bg-primary-dark',
  'bg-primary-light',
  'bg-primary-lighter',  // 👈 Add new variant here
  // ... other classes
],
```

### 3. The dev server will automatically reload with new colors!

No need to restart - Vite HMR will apply changes instantly.

## Using Theme Colors in Components

### Background Colors
```tsx
<div className="bg-primary">Main brand color</div>
<div className="bg-primary-light">Lighter variant</div>
<div className="bg-primary-dark">Darker variant</div>
```

### Text Colors
```tsx
<p className="text-primary">Primary text</p>
<p className="text-accent">Accent text</p>
```

### Border Colors
```tsx
<div className="border border-primary">Primary border</div>
<input className="focus:border-primary">Focus state</input>
```

### Hover States
```tsx
<button className="bg-primary hover:bg-primary-dark">
  Hover Effect
</button>
```

## Typography

### Update Fonts

Edit the `fontFamily` section in tailwind.config.js:

```js
fontFamily: {
  sans: ['Inter', 'system-ui', 'sans-serif'],      // 👈 Body font
  heading: ['Poppins', 'Inter', 'sans-serif'],     // 👈 Heading font
},
```

### Using Fonts
```tsx
<p className="font-sans">Body text with Inter</p>
<h1 className="font-heading">Heading with Poppins</h1>
```

## Color Naming Convention

- `primary` - Main brand color (navy blue #1E3A8A)
- `primary-light` - Lighter variant for backgrounds
- `primary-dark` - Darker variant for hover states
- `accent` - Secondary brand color (emerald #10B981)
- `accent-light` - Lighter accent variant
- `accent-dark` - Darker accent variant

## Examples of Theme Updates

### Example 1: Change to Purple Theme
```js
colors: {
  primary: {
    light: '#A78BFA',    // Light purple
    DEFAULT: '#7C3AED',  // Purple
    dark: '#6D28D9',     // Dark purple
  },
}
```

### Example 2: Change to Green Theme
```js
colors: {
  primary: {
    light: '#86EFAC',    // Light green
    DEFAULT: '#22C55E',  // Green
    dark: '#16A34A',     // Dark green
  },
}
```

### Example 3: Add Custom Color
```js
colors: {
  primary: { /* ... */ },
  accent: { /* ... */ },
  success: {
    light: '#BBF7D0',
    DEFAULT: '#22C55E',
    dark: '#16A34A',
  },
}
```

Then add to safelist:
```js
safelist: [
  // ... existing classes
  'bg-success',
  'text-success',
  'border-success',
],
```

## Best Practices

1. **Always use theme colors** instead of arbitrary values:
   - ✅ `className="bg-primary"`
   - ❌ `className="bg-[#1E3A8A]"`

2. **Maintain contrast ratios** for accessibility (WCAG 2.1 AA):
   - Text on primary: minimum 4.5:1 contrast
   - Large text: minimum 3:1 contrast

3. **Test in both light and dark modes** if implementing dark mode

4. **Keep the safelist updated** when adding new color variants

## Migration from SCSS Variables

Old SCSS approach:
```scss
$primary-color: #1E3A8A;
.button {
  background: $primary-color;
}
```

New Tailwind approach:
```tsx
<button className="bg-primary">Button</button>
```

Benefits:
- ✅ No compilation needed for color changes
- ✅ IntelliSense support in VS Code
- ✅ Automatic purging of unused styles
- ✅ Consistent naming across all components
