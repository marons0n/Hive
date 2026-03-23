import type { TextStyle } from 'react-native';

import { Colors, HiveFonts } from '@/constants/theme';

/**
 * App-wide typography presets.
 *
 * Use like:
 *   <ThemedText style={Typography.h1}>Title</ThemedText>
 *   <ThemedText style={[Typography.h2, { marginTop: 12 }]}>Subtitle</ThemedText>
 */
export const Typography: Record<string, TextStyle> = {
  // Generic
  h1: {
    fontFamily: HiveFonts.satoshi,
    fontSize: 32,
    fontWeight: '700',
    color: Colors.light.text,
  },
  h2: {
    fontFamily: HiveFonts.satoshi,
    fontSize: 24,
    fontWeight: '600',
    color: Colors.light.text,
  },
  body: {
    fontFamily: HiveFonts.satoshi,
    fontSize: 16,
    fontWeight: '400',
    color: Colors.light.text,
  },
  caption: {
    fontFamily: HiveFonts.satoshi,
    fontSize: 12,
    fontWeight: '400',
    color: Colors.light.text,
    opacity: 0.75,
  },

  // Search screen
  searchInput: {
    fontFamily: HiveFonts.satoshi,
    fontSize: 16,
    fontWeight: '500',
    color: Colors.light.amber,
  },
  listingTitle: {
    fontFamily: HiveFonts.satoshi,
    fontSize: 22,
    fontWeight: '600',
    color: Colors.light.amber,
  },
  listingPrice: {
    fontFamily: HiveFonts.satoshi,
    fontSize: 24,
    fontWeight: '600',
    color: Colors.light.text,
  },
};
