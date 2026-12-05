import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { c } from '../theme';

export default function Ico({ n, s = 24, color = c.text, style }) {
  return <MaterialCommunityIcons name={n} size={s} color={color} style={style} />;
}
