// 1. ¡Este es tu nuevo color primario de Figma!
const tintColor = '#5AB198';

// 2. Aquí definimos tu nueva paleta de colores
export default {
  light: {
    text: '#1A202C', // Gris oscuro (para texto)
    background: '#FFFFFF', // Blanco
    tint: tintColor, // Tu verde azulado
    icon: '#A0AEC0', // Gris claro (para íconos/placeholders)
    tabIconDefault: '#A0AEC0',
    tabIconSelected: tintColor,
  },
  dark: {
    text: '#FFFFFF', // Blanco (para texto)
    background: '#1C1C1E', // Nuestro fondo oscuro
    tint: tintColor, // Tu verde azulado
    icon: '#718096', // Gris (para íconos/placeholders)
    tabIconDefault: '#718096',
    tabIconSelected: tintColor,
  },
};