import { useWindowDimensions } from 'react-native';

// Orientación y tamaño: en un celular acostado (ancho > alto y poca altura) la barra de pestañas pasa a un lado.
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const horizontal = width > height;
  const celularHorizontal = horizontal && height < 600;
  return {
    ancho: width,
    alto: height,
    horizontal,
    celularHorizontal,
    ancha: width >= 720, // espacio para dos columnas
    columnas: width >= 900 ? 4 : width >= 640 ? 3 : 2,
  };
}
