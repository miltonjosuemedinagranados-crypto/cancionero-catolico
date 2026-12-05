import React from 'react';
import { Text as RNText, TextInput as RNTextInput } from 'react-native';
import { sans } from '../theme';

// Text / TextInput con la tipografía Montserrat por defecto (los títulos pasan su propia fuente).
export function Text(props) {
  return <RNText {...props} style={[{ fontFamily: sans }, props.style]} />;
}
export const TextInput = React.forwardRef(function TextInput(props, ref) {
  return <RNTextInput ref={ref} {...props} style={[{ fontFamily: sans }, props.style]} />;
});
