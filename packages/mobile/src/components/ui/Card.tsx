import React from 'react';
import { View, ViewProps, StyleSheet } from 'react-native';
import { colors, spacing, radius } from '@/theme';

interface CardProps extends ViewProps {
  children: React.ReactNode;
}

export function Card({ style, children, ...rest }: CardProps) {
  return (
    <View style={[styles.card, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
});
