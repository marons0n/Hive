import { useRef, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
  Dimensions,
  FlatList
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Colors } from '@/constants/theme';

const { width } = Dimensions.get('window');

// Mock Data
const CATEGORIES = [
  { id: '1', label: 'Clothes' },
  { id: '2', label: 'Textbooks' },
  { id: '3', label: 'Furniture' },
  { id: '4', label: 'Electronics' },
  { id: '5', label: 'Services' },
];

const RECENTLY_VIEWED = [
  { id: '1', title: 'Product 1', price: '$45', image: null }, // Placeholder image
  { id: '2', title: 'Service 2', price: '$7/hr', image: null },
  { id: '3', title: 'Product 3', price: '$22', image: null },
];

const FOR_YOU_ITEMS = [
  { id: '4', title: 'Product 4', price: '$45', image: null },
  { id: '5', title: 'Calculus Textbook', price: '$30', image: null },
  { id: '6', title: 'Desk Lamp', price: '$15', image: null },
];

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const iconColor = useThemeColor({}, 'icon');
  const backgroundColor = useThemeColor({}, 'background');

  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  // Header logo - using require for local assets if available
  // Note: user mentioned lehigh2x but it wasn't found, using a placeholder icon for now.
  const hiveLogo = require('@/assets/images/primary-black-2x.png');
  const lehighLogo = require('@/assets/images/lehigh-2x.png');

  const renderCategoryPill = (item: typeof CATEGORIES[0]) => {
    const isActive = item.id === activeCategory;

    return (
      <TouchableOpacity
        key={item.id}
        onPress={() => setActiveCategory(isActive ? null : item.id)}
        style={[
          styles.categoryPill,
          isActive ? styles.categoryPillActive : styles.categoryPillInactive,
        ]}
      >
        <ThemedText
          style={[
            styles.categoryText,
            isActive ? styles.categoryTextActive : styles.categoryTextInactive,
          ]}
        >
          {item.label}
        </ThemedText>
        {isActive && (
          <IconSymbol
            name="xmark.circle.fill"
            size={16}
            color="#F4B400"
            style={{ marginLeft: 4 }}
          />
        )}
      </TouchableOpacity>
    );
  };

  const renderRecentItem = ({ item }: { item: typeof RECENTLY_VIEWED[0] }) => (
    <View style={styles.recentItemContainer}>
      <View style={styles.recentItemImagePlaceholder} />
      <ThemedText style={styles.itemTitle} numberOfLines={1}>{item.title}</ThemedText>
      <ThemedText style={styles.itemPrice}>{item.price}</ThemedText>
    </View>
  );

  const renderForYouItem = ({ item }: { item: typeof FOR_YOU_ITEMS[0] }) => (
    <View style={styles.forYouItemContainer}>
      <View style={styles.forYouImagePlaceholder} />
      <View style={styles.forYouDetails}>
        <ThemedText style={styles.forYouTitle} numberOfLines={1}>{item.title}</ThemedText>
        <ThemedText style={styles.itemPrice}>{item.price}</ThemedText>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Header */}
        <View style={styles.header}>
          <Image source={hiveLogo} style={styles.logo} resizeMode="contain" />
          {/* Placeholder for Lehigh Logo */}
          <View style={styles.universityLogoPlaceholder}>
            {/* Using a placeholder standard icon as the lehigh logo was not found */}
            <Image source={lehighLogo} style={styles.logo} resizeMode="contain" />
          </View>
        </View>

        {/* Search Bar */}
        <TouchableOpacity
          style={styles.searchBar}
          onPress={() => router.push('/(tabs)/search')}
          activeOpacity={0.9}
        >
          <IconSymbol name="magnifyingglass" size={20} color="#999" style={{ marginRight: 8 }} />
          <ThemedText style={styles.searchPlaceholder}>Search for anything...</ThemedText>
          <IconSymbol name="mic.fill" size={20} color="#999" style={{ marginLeft: 'auto' }} />
        </TouchableOpacity>

        {/* Categories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesContainer}
          style={styles.categoriesScroll}
        >
          {CATEGORIES.map(renderCategoryPill)}
        </ScrollView>

        {/* Recently Viewed */}
        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>Recently viewed</ThemedText>
          <TouchableOpacity>
            <ThemedText style={styles.seeMore}>See more</ThemedText>
          </TouchableOpacity>
        </View>

        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={RECENTLY_VIEWED}
          renderItem={renderRecentItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.recentList}
          style={{ marginBottom: 24 }}
        />

        {/* For You */}
        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>For you</ThemedText>
        </View>

        <View style={styles.forYouList}>
          {FOR_YOU_ITEMS.map((item) => (
            <View key={item.id} style={styles.forYouItemContainer}>
              <View style={styles.forYouImagePlaceholder} />
              <View style={styles.forYouDetails}>
                <ThemedText style={styles.forYouTitle} numberOfLines={1}>{item.title}</ThemedText>
                <ThemedText style={styles.itemPrice}>{item.price}</ThemedText>
              </View>
            </View>
          ))}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  logo: {
    width: 120,
    height: 50,
  },
  universityLogoPlaceholder: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F7F7',
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 50,
    borderRadius: 25,
  },
  searchPlaceholder: {
    flex: 1,
    color: '#999',
    fontSize: 16,
  },
  categoriesScroll: {
    marginBottom: 16,
    height: 40,
  },
  categoriesContainer: {
    paddingHorizontal: 20,
    gap: 10,
    alignItems: 'center',
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    //paddingVertical: 8,
    paddingTop: 4,
    paddingBottom: 4,
    borderRadius: 20,
    height: 38,
    justifyContent: 'center',
  },
  categoryPillActive: {
    backgroundColor: '#FFF',
    borderWidth: 1.5,
    borderColor: '#F4B400',
  },
  categoryPillInactive: {
    backgroundColor: '#F4B400',
    borderWidth: 1.5,
    borderColor: '#F4B400',
  },
  categoryText: {
    fontSize: 15,
    fontWeight: '600',
  },
  categoryTextActive: {
    color: '#F4B400',
  },
  categoryTextInactive: {
    color: '#FFF',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 35,
    fontWeight: 'bold',
    color: '#000',
    paddingTop: 30,
  },
  seeMore: {
    fontSize: 14,
    color: '#666',
    textDecorationLine: 'underline',
    marginBottom: 4,
  },
  recentList: {
    paddingHorizontal: 20,
    gap: 16,
  },
  recentItemContainer: {
    width: 140,
    marginRight: 16,
  },
  recentItemImagePlaceholder: {
    width: 140,
    height: 140,
    backgroundColor: '#D9D9D9',
    borderRadius: 12,
    marginBottom: 8,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '400',
    marginBottom: 4,
    color: '#000',
  },
  itemPrice: {
    fontSize: 15,
    marginTop: -4,
    fontWeight: '700',
    color: '#000',
  },
  forYouList: {
    paddingHorizontal: 20,
    gap: 20,
  },
  forYouItemContainer: {
    marginBottom: 0,
  },
  forYouImagePlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#D9D9D9',
    borderRadius: 12,
    marginBottom: 12,
  },
  forYouDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  forYouTitle: {
    fontSize: 16,
    fontWeight: '400',
    color: '#000',
  },
});
