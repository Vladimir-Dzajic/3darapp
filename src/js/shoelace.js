// 1️⃣ Shoelace core
import '@shoelace-style/shoelace/dist/shoelace.js';

// 2️⃣ Theme
import '@shoelace-style/shoelace/dist/themes/light.css';

// 3️⃣ Components
import '@shoelace-style/shoelace/dist/components/icon-button/icon-button.js';
import '@shoelace-style/shoelace/dist/components/dropdown/dropdown.js';
import '@shoelace-style/shoelace/dist/components/menu/menu.js';
import '@shoelace-style/shoelace/dist/components/menu-item/menu-item.js';
import '@shoelace-style/shoelace/dist/components/color-picker/color-picker.js';

// 4️⃣ Set the base path so icons load correctly
import { setBasePath } from '@shoelace-style/shoelace/dist/utilities/base-path.js';

// Vite dev server serves node_modules at /node_modules/
setBasePath('/node_modules/@shoelace-style/shoelace/dist');
