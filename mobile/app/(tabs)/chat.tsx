import { useMemo } from 'react';
import { FlatList, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { AnimatedHiveLogo } from '@/components/ui/AnimatedHiveLogo';
import { Colors } from '@/constants/theme';

type ChatPreview = {
  id: string;
  name: string;
  preview: string;
  isNew?: boolean;
};

const MOCK_CHATS: ChatPreview[] = [
  {
    id: '1',
    name: 'John Doe',
    preview: 'Im Interested in this product',
    isNew: true,
  },
  {
    id: '2',
    name: 'Matt Aronson',
    preview: 'Im glad we could work something out',
    isNew: true,
  },
  {
    id: '3',
    name: 'Evan Smith',
    preview: 'Would you be willing to do $34?',
  },
];

export default function ChatListScreen() {
  const router = useRouter();

  // Follow Figma (force the light palette for now).
  const backgroundColor = Colors.light.screenBackground;
  const ink = Colors.light.ink;
  const accent = Colors.light.accent;

  const separatorColor = useMemo(() => 'rgba(20, 20, 19, 0.15)', []);
  const secondaryText = useMemo(() => 'rgba(20, 20, 19, 0.6)', []);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      <View style={styles.header}>
        <AnimatedHiveLogo refreshing={false} />
      </View>

      <FlatList
        data={MOCK_CHATS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: separatorColor }]} />
        )}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.row}
            onPress={() =>
              router.push({
                // use the dynamic route pattern so typed routes stay happy
                pathname: '/chat/[id]',
                params: { id: item.id, name: item.name },
              } as any)
            }
          >
            <View style={styles.rowText}>
              <ThemedText style={[styles.name, { color: ink }]}>{item.name}</ThemedText>
              <ThemedText
                style={[styles.preview, { color: secondaryText }]}
                numberOfLines={1}
              >
                {item.preview}
              </ThemedText>
            </View>

            {item.isNew ? (
              <View style={[styles.newBadge, { borderColor: accent }]}>
                <ThemedText style={[styles.newBadgeText, { color: accent }]}>new</ThemedText>
              </View>
            ) : null}
          </TouchableOpacity>
        )}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 6,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  rowText: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
  },
  preview: {
    fontSize: 14,
  },
  newBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  newBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'lowercase',
  },
  separator: {
    height: 1,
    width: '100%',
  },
});
