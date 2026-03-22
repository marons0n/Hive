import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  FlatList,
  TouchableOpacity,
  useColorScheme,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { AnimatedHiveLogo } from '@/components/ui/AnimatedHiveLogo';
import { useThemeColor } from '@/hooks/use-theme-color';

const CONVERSATIONS = [
  {
    id: '1',
    name: 'John Doe',
    message: 'Im Interested in this product',
    isNew: true,
  },
  {
    id: '2',
    name: 'Matt Aronson',
    message: 'Im glad we could work something out',
    isNew: true,
  },
  {
    id: '3',
    name: 'Evan Smith',
    message: 'Would you be willing to do $34?',
    isNew: false,
  },
];

export default function MessagesScreen() {
  const colorScheme = useColorScheme();
  const backgroundColor = useThemeColor({}, 'background');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 2000);
  };

  const renderItem = ({ item }: { item: typeof CONVERSATIONS[0] }) => {
    return (
      <TouchableOpacity style={styles.conversationItem} activeOpacity={0.7}>
        <View style={styles.itemHeader}>
          <ThemedText style={styles.nameText}>{item.name}</ThemedText>
          {item.isNew && (
            <View style={styles.newBadge}>
              <ThemedText style={styles.newMessageText}>new</ThemedText>
            </View>
          )}
        </View>
        <ThemedText style={styles.messageText} numberOfLines={1}>
          {item.message}
        </ThemedText>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      <View style={styles.header}>
        <AnimatedHiveLogo refreshing={refreshing} />
      </View>
      <FlatList
        data={CONVERSATIONS}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#434343ff" />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 10,
  },
  listContent: {
    paddingBottom: 120, // accommodate bottom tab bar
  },
  conversationItem: {
    paddingVertical: 18,
    marginHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E6E6E6',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  nameText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#000',
  },
  newBadge: {
    borderWidth: 1.5,
    borderColor: '#F4B400',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  newMessageText: {
    fontSize: 14,
    color: '#F4B400',
    fontWeight: '500',
  },
  messageText: {
    fontSize: 15,
    color: '#888',
    fontWeight: '500',
  },
});
