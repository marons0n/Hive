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
  FlatList,
  RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Colors } from '@/constants/theme';
import { AnimatedHiveLogo } from '@/components/ui/AnimatedHiveLogo';
import { API_V1_BASE_URL } from '@/constants/api';

const { width } = Dimensions.get('window');

import { useEffect } from 'react';

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const iconColor = useThemeColor({}, 'icon');
  const backgroundColor = useThemeColor({}, 'background');

  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<any[]>([]);
  const [forYouItems, setForYouItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHomeData = async () => {
    try {
      // Fetch Categories
      const catRes = await fetch(`${API_V1_BASE_URL}/categories`, { credentials: 'include' });
      const catData = await catRes.json();
      if (catData?.categories) setCategories(catData.categories);

      // Fetch Recently Viewed
      const rvRes = await fetch(`${API_V1_BASE_URL}/listings/recently-viewed`, { credentials: 'include' });
      const rvData = await rvRes.json();
      if (rvData?.listings) setRecentlyViewed(rvData.listings);

    } catch (err) {
      console.error('Error fetching home data:', err);
    }
  };

  const fetchForYouListings = async (categoryId: string | null) => {
    try {
      let url = `${API_V1_BASE_URL}/listings?size=10`;
      if (categoryId) {
        url += `&categoryIds=${categoryId}`;
      }
      const forYouRes = await fetch(url, { credentials: 'include' });
      const forYouData = await forYouRes.json();
      if (forYouData?.content) setForYouItems(forYouData.content);
    } catch (err) {
      console.error('Error fetching For You listings:', err);
    }
  };

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      await fetchHomeData();
      await fetchForYouListings(activeCategory);
      setLoading(false);
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!loading) {
      fetchForYouListings(activeCategory);
    }
  }, [activeCategory]);

  const onRefresh = async () => {
    setRefreshing(true);
    const start = Date.now();
    await fetchHomeData();
    await fetchForYouListings(activeCategory);
    const elapsed = Date.now() - start;

    // Ensure the animation has at least 3000ms to play its full 2-cycle slide effect
    // before dismissing the refresh control.
    if (elapsed < 3000) {
      setTimeout(() => setRefreshing(false), 3000 - elapsed);
    } else {
      setRefreshing(false);
    }
  };

  // Header logo - using require for local assets if available
  // Note: user mentioned lehigh2x but it wasn't found, using a placeholder icon for now.
  const lehighLogo = require('@/assets/images/lehigh-2x.png');

  const renderCategoryPill = (item: any) => {
    const isActive = item.id.toString() === activeCategory;

    return (
      <TouchableOpacity
        key={item.id}
        onPress={() => setActiveCategory(isActive ? null : item.id.toString())}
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
          {item.name}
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

  const renderRecentItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.recentItemContainer}
      onPress={() => router.push(`/listing/${item.id}`)}
      activeOpacity={0.8}
    >
      {item.thumbnailUrl ? (
        <Image style={styles.recentItemImagePlaceholder} source={{ uri: item.thumbnailUrl }} />
      ) : (
        <View style={styles.recentItemImagePlaceholder} />
      )}
      <ThemedText style={styles.itemTitle} numberOfLines={1}>{item.title}</ThemedText>
      <ThemedText style={styles.itemPrice}>${item.price}</ThemedText>
    </TouchableOpacity>
  );

  const renderForYouItem = ({ item }: { item: any }) => (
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
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#434343ff" />
        }
      >

        {/* Header */}
        <View style={styles.header}>
          <AnimatedHiveLogo refreshing={refreshing} />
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
          {categories.map(renderCategoryPill)}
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
          data={recentlyViewed}
          renderItem={renderRecentItem}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.recentList}
          style={{ marginBottom: 24 }}
        />

        {/* For You */}
        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>For you</ThemedText>
        </View>

        <View style={styles.forYouList}>
          {forYouItems.map((item) => (
            <View key={item.id.toString()} style={styles.forYouItemContainer}>
              {item.images && item.images.length > 0 ? (
                <View style={[styles.forYouImagePlaceholder, { overflow: 'hidden', backgroundColor: 'transparent' }]}>
                  <ScrollView
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    nestedScrollEnabled={true}
                    style={{ flex: 1 }}
                  >
                    {item.images.map((img: any, idx: number) => (
                      <TouchableOpacity
                        key={`foryou-${item.id}-img-${idx}`}
                        activeOpacity={0.9}
                        onPress={() => router.push(`/listing/${item.id}`)}
                        style={{ width: width - 40, height: '100%' }}
                      >
                        <Image
                          source={{ uri: img.imageUrl || img.thumbnailUrl }}
                          style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                        />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              ) : (
                <TouchableOpacity onPress={() => router.push(`/listing/${item.id}`)} activeOpacity={0.9}>
                  <View style={styles.forYouImagePlaceholder} />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => router.push(`/listing/${item.id}`)} activeOpacity={0.9}>
                <View style={styles.forYouDetails}>
                  <ThemedText style={styles.forYouTitle} numberOfLines={1}>{item.title}</ThemedText>
                  <ThemedText style={styles.itemPrice}>${item.price}</ThemedText>
                </View>
              </TouchableOpacity>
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
