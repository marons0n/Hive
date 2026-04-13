import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { Colors } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { IconSymbol } from '@/components/ui/icon-symbol';

const DEFAULT_API_ORIGIN =
  typeof window !== 'undefined' && (window as any)?.location?.origin
    ? (window as any).location.origin
    : 'http://localhost:8080';

const API_ORIGIN = process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_ORIGIN;
const API_BASE_URL = `${API_ORIGIN}/api/v1`;

const TITLE_MAX = 100;
const DESCRIPTION_MAX = 500;

type Status = 'ACTIVE' | 'SOLD';

type Category = { id: number; name: string };

type ListingDetails = {
  id: number;
  userId: number;
  title: string;
  description: string;
  price: string;
  isTradeable: boolean;
  status?: string;
  categories?: Category[];
};

export default function EditListingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();

  const listingId = useMemo(() => {
    const raw = String(params.id || '').trim();
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  }, [params.id]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [isTradeable, setIsTradeable] = useState(false);
  const [status, setStatus] = useState<Status>('ACTIVE');

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!listingId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const [listingRes, catsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/listings/${listingId}`, { credentials: 'include' }),
          fetch(`${API_BASE_URL}/categories`),
        ]);

        if (!listingRes.ok) {
          throw new Error(await listingRes.text());
        }

        const listing: ListingDetails = await listingRes.json();
        setTitle(String(listing?.title || ''));
        setDescription(String(listing?.description || ''));
        setPrice(String(listing?.price || '').replace(/^\$/, ''));
        setIsTradeable(Boolean(listing?.isTradeable));

        const normalizedStatus = String(listing?.status || 'ACTIVE').toUpperCase();
        setStatus(normalizedStatus === 'SOLD' ? 'SOLD' : 'ACTIVE');

        const selected = (listing?.categories || [])
          .map((c) => Number(c.id))
          .filter((id) => Number.isFinite(id));
        setSelectedCategories(Array.from(new Set(selected)).slice(0, 3));

        const catsJson = await catsRes.json().catch(() => ({}));
        const list = Array.isArray(catsJson?.categories) ? catsJson.categories : [];
        setCategories(list);
      } catch (e: any) {
        console.error('Error loading listing for edit:', e);
        Alert.alert('Error', e?.message || 'Failed to load listing.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [listingId]);

  const toggleCategory = (id: number) => {
    setSelectedCategories((prev) => {
      const exists = prev.includes(id);
      if (exists) return prev.filter((c) => c !== id);
      if (prev.length >= 3) {
        Alert.alert('Limit reached', 'You can select up to 3 categories.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const canSave = useMemo(() => {
    if (!title.trim()) return false;
    if (!description.trim()) return false;
    if (!price.trim()) return false;
    return selectedCategories.length <= 3;
  }, [title, description, price, selectedCategories.length]);

  const save = async () => {
    if (!listingId) return;
    if (!canSave || saving) return;

    try {
      setSaving(true);

      const res = await fetch(`${API_BASE_URL}/listings/${listingId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          price: price.trim(),
          isTradeable,
          status,
          categoryIds: selectedCategories,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to save listing');
      }

      Alert.alert('Saved', 'Your changes have been saved.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      console.error('Error saving listing:', e);
      Alert.alert('Error', e?.message || 'Failed to save listing.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color={Colors.light.amber} />
      </SafeAreaView>
    );
  }

  if (!listingId) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={styles.errorText}>Invalid listing.</Text>
        <Pressable onPress={() => router.back()} style={styles.backInline}>
          <Text style={styles.backInlineText}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={10}>
            <IconSymbol name="chevron.left" size={24} color={Colors.light.text} />
          </Pressable>
          <Text style={[Typography.h2, styles.headerTitle]}>Edit Listing</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={styles.sectionTitle}>Details</Text>

          <Text style={styles.label}>Title *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            maxLength={TITLE_MAX}
            placeholder=""
            placeholderTextColor={Colors.light.icon}
          />
          <Text style={styles.counterText}>{`${title.length}/${TITLE_MAX} characters`}</Text>

          <Text style={[styles.label, { marginTop: 18 }]}>Description *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            maxLength={DESCRIPTION_MAX}
            multiline
            textAlignVertical="top"
            placeholder=""
            placeholderTextColor={Colors.light.icon}
          />
          <Text style={styles.counterText}>{`${description.length}/${DESCRIPTION_MAX} characters`}</Text>

          <Text style={[styles.label, { marginTop: 18 }]}>Price *</Text>
          <TextInput
            style={styles.input}
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
            placeholder=""
            placeholderTextColor={Colors.light.icon}
          />

          <Text style={[styles.label, { marginTop: 22 }]}>Categories *</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesContainer}
            style={styles.categoriesScroll}
          >
            {categories.map((item) => {
              const isActive = selectedCategories.includes(item.id);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => toggleCategory(item.id)}
                  style={[styles.categoryPill, isActive ? styles.categoryPillActive : styles.categoryPillInactive]}
                >
                  <Text style={[styles.categoryText, isActive ? styles.categoryTextActive : styles.categoryTextInactive]}>
                    {item.name}
                  </Text>
                  {isActive && (
                    <IconSymbol name="xmark.circle.fill" size={16} color={Colors.light.amber} style={{ marginLeft: 4 }} />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
          <Text style={styles.categoryCounterText}>{`${selectedCategories.length} categories selected (max 3)`}</Text>

          <Text style={[styles.label, { marginTop: 22 }]}>Open to Trade</Text>
          <View style={styles.toggleRow}>
            <Pressable
              onPress={() => setIsTradeable(false)}
              style={[styles.togglePill, !isTradeable ? styles.togglePillActive : styles.togglePillInactive]}
            >
              <Text style={[styles.toggleText, !isTradeable ? styles.toggleTextActive : styles.toggleTextInactive]}>No</Text>
            </Pressable>
            <Pressable
              onPress={() => setIsTradeable(true)}
              style={[styles.togglePill, isTradeable ? styles.togglePillActive : styles.togglePillInactive]}
            >
              <Text style={[styles.toggleText, isTradeable ? styles.toggleTextActive : styles.toggleTextInactive]}>Yes</Text>
            </Pressable>
          </View>

          <Text style={[styles.label, { marginTop: 22 }]}>Status</Text>
          <View style={styles.toggleRow}>
            <Pressable
              onPress={() => setStatus('ACTIVE')}
              style={[styles.togglePill, status === 'ACTIVE' ? styles.togglePillActive : styles.togglePillInactive]}
            >
              <Text style={[styles.toggleText, status === 'ACTIVE' ? styles.toggleTextActive : styles.toggleTextInactive]}>Active</Text>
            </Pressable>
            <Pressable
              onPress={() => setStatus('SOLD')}
              style={[styles.togglePill, status === 'SOLD' ? styles.togglePillActive : styles.togglePillInactive]}
            >
              <Text style={[styles.toggleText, status === 'SOLD' ? styles.toggleTextActive : styles.toggleTextInactive]}>Sold</Text>
            </Pressable>
          </View>

          <View style={{ height: 18 }} />

          <Pressable
            onPress={save}
            disabled={!canSave || saving}
            style={[styles.primaryButton, { opacity: !canSave || saving ? 0.5 : 1 }]}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.primaryButtonText}>Save Changes</Text>
            )}
          </Pressable>

          <View style={{ height: 24 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  flex: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  errorText: {
    color: Colors.light.text,
    fontSize: 16,
  },
  backInline: {
    marginTop: 14,
  },
  backInlineText: {
    color: Colors.light.amber,
    fontSize: 16,
    fontWeight: '600',
  },
  headerRow: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: Colors.light.text,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.icon,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  textArea: {
    minHeight: 120,
  },
  counterText: {
    marginTop: 6,
    fontSize: 12,
    color: Colors.light.icon,
  },
  categoriesScroll: {
    marginTop: 4,
  },
  categoriesContainer: {
    gap: 10,
    paddingVertical: 4,
    paddingRight: 10,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
  },
  categoryPillActive: {
    backgroundColor: Colors.light.text,
    borderColor: Colors.light.text,
  },
  categoryPillInactive: {
    backgroundColor: Colors.light.background,
    borderColor: Colors.light.icon,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryTextActive: {
    color: Colors.light.background,
  },
  categoryTextInactive: {
    color: Colors.light.text,
  },
  categoryCounterText: {
    marginTop: 8,
    fontSize: 12,
    color: Colors.light.icon,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  togglePill: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  togglePillActive: {
    backgroundColor: Colors.light.amber,
    borderColor: Colors.light.amber,
  },
  togglePillInactive: {
    backgroundColor: '#ffffff',
    borderColor: Colors.light.amber,
  },
  toggleText: {
    fontSize: 15,
    fontWeight: '700',
  },
  toggleTextActive: {
    color: '#ffffff',
  },
  toggleTextInactive: {
    color: Colors.light.amber,
  },
  primaryButton: {
    marginTop: 10,
    backgroundColor: Colors.light.amber,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
});
