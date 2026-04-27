import React, { useMemo, useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { Stack, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';

import { Colors } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { API_ORIGIN } from '@/constants/api';

type ListingType = 'ITEM' | 'SERVICE';

const TOTAL_STEPS = 4;
const TITLE_MAX = 100;
const DESCRIPTION_MAX = 500;
const TRADE_MAX = 300;

export default function CreateListingWizardScreen() {
  const router = useRouter();

  const [step, setStep] = useState(1);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [listingType, setListingType] = useState<ListingType | null>(null);
  const [forSale, setForSale] = useState(false);
  const [forTrade, setForTrade] = useState(false);

  const [price, setPrice] = useState('');
  const [selectedTradeCategories, setSelectedTradeCategories] = useState<number[]>([]);

  const [images, setImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNextHovered, setIsNextHovered] = useState(false);

  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const catRes = await fetch(`${API_ORIGIN}/api/v1/categories`, { credentials: 'include' });
        const catData = await catRes.json();
        if (catData?.categories) setCategories(catData.categories);
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    };
    fetchCategories();
  }, []);

  const toggleCategory = (id: number) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const toggleTradeCategory = (id: number) => {
    setSelectedTradeCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handlePriceChange = (text: string) => {
    let newText = text.replace(/[^0-9.]/g, '');
    const parts = newText.split('.');
    if (parts.length > 2) {
      newText = parts[0] + '.' + parts.slice(1).join('');
    }
    if (newText.includes('.')) {
      const [intPart, decPart] = newText.split('.');
      newText = `${intPart}.${decPart.slice(0, 2)}`;
    }
    setPrice(newText);
  };

  const progress = useMemo(() => Math.min(Math.max(step / TOTAL_STEPS, 0), 1), [step]);

  const canGoNext = useMemo(() => {
    if (step === 1) return title.trim().length > 0 && description.trim().length > 0;
    if (step === 2) return !!listingType && (forSale || forTrade);
    if (step === 3) {
      if (forSale && !price.trim()) return false;
      if (forTrade && selectedTradeCategories.length === 0) return false;
      return true;
    }
    return true;
  }, [step, title, description, listingType, forSale, forTrade, price, selectedTradeCategories]);

  const nextLabel = useMemo(() => {
    if (step < TOTAL_STEPS) return 'Next →';
    return 'Create Listing →';
  }, [step]);

  const pickImages = async () => {
    if (images.length >= 10) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 10 - images.length,
      quality: 1,
    });

    if (!result.canceled) {
      const newUris = result.assets.map((asset) => asset.uri);
      setImages((prev) => [...prev, ...newUris].slice(0, 10));
    }
  };

  const removeImage = (indexToRemove: number) => {
    setImages((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const createListing = async () => {
    if (!title.trim() || !description.trim() || !price.trim() || !listingType) {
      Toast.show({ type: 'error', text1: 'Missing fields', text2: 'Please fill out all required fields.' });
      return;
    }

    try {
      setIsSubmitting(true);
      const apiUrl = API_ORIGIN;

      const createRes = await fetch(`${apiUrl}/api/v1/listings`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          price: price.trim(),
          listingType,
          categoryIds: selectedCategories,
          isTradeable: forTrade,
          tradeCategoryIds: selectedTradeCategories,
        }),
      });

      if (!createRes.ok) {
        const errText = await createRes.text();
        throw new Error(
          `Failed to create listing (${createRes.status}): ${errText || createRes.statusText}`
        );
      }

      const newListing = await createRes.json();

      if (images.length > 0) {
        const formData = new FormData();
          if (Platform.OS === 'web') {
            for (const [index, uri] of images.entries()) {
              const filename = uri.split('/').pop() || `image-${index}.jpg`;
              const resp = await fetch(uri);
              if (!resp.ok) {
                throw new Error(`Failed to read image ${index + 1} for upload.`);
              }
              const blob = await resp.blob();
              formData.append('files', blob, filename);
            }
          } else {
            images.forEach((uri, index) => {
              const filename = uri.split('/').pop() || `image-${index}.jpg`;
              const match = /\.(\w+)$/.exec(filename);
              const type = match ? `image/${match[1]}` : 'image/jpeg';

              formData.append('files', {
                uri,
                name: filename,
                type,
              } as any);
            });
          }

        const uploadRes = await fetch(`${apiUrl}/api/v1/listings/${newListing.id}/images`, {
          method: 'POST',
          credentials: 'include',
          body: formData,
        });

        if (!uploadRes.ok) {
          const errText = await uploadRes.text();
          throw new Error(
            `Listing created, but image upload failed (${uploadRes.status}): ${errText || uploadRes.statusText}`
          );
        }
      }

      if (Platform.OS === 'web') {
        router.back();
      } else {
        Toast.show({ type: 'success', text1: 'Success', text2: 'Listing posted successfully!' });
        router.back();
      }
    } catch (e: any) {
      console.error('Error creating listing:', e);

      let message = e?.message || 'Failed to post listing. Please try again.';
      // If the server returned JSON, try to extract the "error" field.
      try {
        const parsed = JSON.parse(message);
        if (parsed?.error && typeof parsed.error === 'string') message = parsed.error;
      } catch {
        // ignore
      }

      if (Platform.OS === 'web') {
        // eslint-disable-next-line no-alert
        window.alert(message);
      } else {
        Toast.show({ type: 'error', text1: 'Error', text2: message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const goBack = () => {
    if (step === 1) {
      router.back();
      return;
    }
    setStep((s) => Math.max(1, s - 1));
  };

  const goNext = async () => {
    if (!canGoNext || isSubmitting) return;

    if (step < TOTAL_STEPS) {
      setStep((s) => Math.min(TOTAL_STEPS, s + 1));
      return;
    }

    await createListing();
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <Pressable onPress={goBack} style={styles.backButton} hitSlop={10}>
            <IconSymbol name="chevron.left" size={24} color="#000000" />
          </Pressable>
          <Text style={[Typography.h2, styles.headerTitle]}>Create a Listing</Text>
        </View>

        {/* Progress */}
        <View style={styles.progressOuter}>
          <View style={[styles.progressFilled, { width: `${progress * 100}%` }]} />
          <View style={styles.progressUnfilled} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.stepText}>{`Step ${step} of ${TOTAL_STEPS}`}</Text>

          {step === 1 && (
            <View style={styles.stepBlock}>
              <Text style={styles.sectionTitle}>Tell us about your listing</Text>
              <Text style={styles.sectionSubtitle}>
                Give your listing a clear title and detailed description
              </Text>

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

              <Text style={[styles.label, { marginTop: 22 }]}>Categories</Text>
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
                      style={[
                        styles.categoryPill,
                        isActive ? styles.categoryPillActive : styles.categoryPillInactive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryText,
                          isActive ? styles.categoryTextActive : styles.categoryTextInactive,
                        ]}
                      >
                        {item.name}
                      </Text>
                      {isActive && (
                        <IconSymbol
                          name="xmark.circle.fill"
                          size={16}
                          color="#F4B400"
                          style={{ marginLeft: 4 }}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Text style={styles.categoryCounterText}>{`${selectedCategories.length} categories selected (min. 1)`}</Text>
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepBlock}>
              <Text style={styles.sectionTitle}>What are you listing?</Text>
              <Text style={styles.sectionSubtitle}>
                Choose the type of listing and how you want to list it
              </Text>

              <Text style={styles.label}>Type *</Text>
              <View style={styles.typeRow}>
                <Pressable
                  onPress={() => setListingType('SERVICE')}
                  style={[styles.typeCard, listingType === 'SERVICE' && styles.typeCardSelected]}
                >
                  <IconSymbol
                    name="gearshape.fill"
                    size={38}
                    color={listingType === 'SERVICE' ? Colors.light.background : Colors.light.text}
                  />
                  <Text
                    style={[
                      styles.typeCardText,
                      listingType === 'SERVICE' && styles.typeCardTextSelected,
                    ]}
                  >
                    Service
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setListingType('ITEM')}
                  style={[styles.typeCard, listingType === 'ITEM' && styles.typeCardSelected]}
                >
                  <IconSymbol
                    name="shippingbox.fill"
                    size={38}
                    color={listingType === 'ITEM' ? Colors.light.background : Colors.light.text}
                  />
                  <Text
                    style={[styles.typeCardText, listingType === 'ITEM' && styles.typeCardTextSelected]}
                  >
                    Item
                  </Text>
                </Pressable>
              </View>

              <Text style={[styles.label, { marginTop: 22 }]}>Available for *</Text>
              <Pressable
                onPress={() => setForSale((v) => !v)}
                style={[styles.optionCard, forSale && styles.optionCardSelected]}
              >
                <View style={styles.optionTextCol}>
                  <Text style={[styles.optionTitle, forSale && styles.optionTitleSelected]}>For Sale</Text>
                  <Text style={[styles.optionSubtitle, forSale && styles.optionSubtitleSelected]}>
                    Set a price for your listing
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => setForTrade((v) => !v)}
                style={[styles.optionCard, forTrade && styles.optionCardSelected]}
              >
                <View style={styles.optionTextCol}>
                  <Text style={[styles.optionTitle, forTrade && styles.optionTitleSelected]}>
                    For Trade
                  </Text>
                  <Text style={[styles.optionSubtitle, forTrade && styles.optionSubtitleSelected]}>
                    List items you want to trade for
                  </Text>
                </View>
              </Pressable>

              <Text style={styles.helperNote}>You can select both options</Text>
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepBlock}>
              <Text style={styles.sectionTitle}>Set your terms</Text>
              <Text style={styles.sectionSubtitle}>
                {forSale && forTrade
                  ? 'Set your price and what you’re interested in trading for'
                  : forSale
                  ? 'Set your price'
                  : 'Set what you’re interested in trading for'}
              </Text>

              {forSale && (
                <>
                  <Text style={styles.label}>Price *</Text>
                  <TextInput
                    style={[styles.input, styles.priceInput]}
                    value={price}
                    onChangeText={handlePriceChange}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={Colors.light.icon}
                  />
                  <Text style={styles.inputHelper}>Enter the price in USD</Text>
                </>
              )}

              {forTrade && (
                <>
                  <Text style={[styles.label, forSale ? { marginTop: 22 } : {}]}>
                    Interested in trading for *
                  </Text>
                  <ScrollView
                    nestedScrollEnabled={true}
                    showsVerticalScrollIndicator={true}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tradeCategoriesContainer}
                    style={styles.tradeCategoriesScroll}
                  >
                    {categories.map((item) => {
                      const isActive = selectedTradeCategories.includes(item.id);
                      return (
                        <Pressable
                          key={`trade-${item.id}`}
                          onPress={() => toggleTradeCategory(item.id)}
                          style={[
                            styles.categoryPill,
                            isActive ? styles.categoryPillActive : styles.categoryPillInactive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.categoryText,
                              isActive ? styles.categoryTextActive : styles.categoryTextInactive,
                            ]}
                          >
                            {item.name}
                          </Text>
                          {isActive && (
                            <IconSymbol
                              name="xmark.circle.fill"
                              size={16}
                              color="#F4B400"
                              style={{ marginLeft: 4 }}
                            />
                          )}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                  <Text style={styles.categoryCounterText}>{`${selectedTradeCategories.length} categories selected (min. 1)`}</Text>
                </>
              )}
            </View>
          )}

          {step === 4 && (
            <View style={styles.stepBlock}>
              <Text style={styles.sectionTitle}>Add photos</Text>
              <Text style={styles.sectionSubtitle}>Add up to 10 photos to showcase your listing</Text>

              <Pressable onPress={pickImages} style={styles.uploadCard}>
                <View style={styles.uploadIconBox}>
                  <Text style={styles.uploadIcon}>↑</Text>
                </View>
                <Text style={styles.uploadTitle}>Tap to upload photos</Text>
                <Text style={styles.uploadSubtitle}>{`${images.length}/10 photos added`}</Text>
              </Pressable>

              <View style={styles.previewCard}>
                {images.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.previewRow}
                  >
                    {images.map((uri, index) => (
                      <View key={`${uri}-${index}`} style={styles.previewWrap}>
                        <Image source={{ uri }} style={styles.previewImage} />
                        <Pressable
                          onPress={() => removeImage(index)}
                          style={styles.removeBadge}
                          hitSlop={10}
                        >
                          <Text style={styles.removeBadgeText}>×</Text>
                        </Pressable>
                      </View>
                    ))}
                  </ScrollView>
                ) : (
                  <View style={styles.previewEmpty}>
                    <View style={styles.previewIconBox}>
                      <Text style={styles.previewIcon}>▢</Text>
                    </View>
                    <Text style={styles.previewEmptyTitle}>No photos added yet</Text>
                    <Text style={styles.previewEmptySubtitle}>Photos are optional but recommended</Text>
                  </View>
                )}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Next button */}
        <View style={styles.footer}>
          <Pressable
            onPress={goNext}
            disabled={!canGoNext || isSubmitting}
            onHoverIn={() => setIsNextHovered(true)}
            onHoverOut={() => setIsNextHovered(false)}
            style={({ pressed }) => [
              styles.nextButton,
              (pressed || isNextHovered) && styles.nextButtonPressed,
              (!canGoNext || isSubmitting) && styles.nextButtonDisabled,
            ]}
          >
            {({ pressed }) => (
              <View style={styles.nextButtonInner}>
                {isSubmitting ? (
                  <ActivityIndicator
                    color={(pressed || isNextHovered) ? Colors.light.background : Colors.light.amber}
                  />
                ) : (
                  <Text
                    style={[
                      styles.nextButtonText,
                      (pressed || isNextHovered) && styles.nextButtonTextPressed,
                    ]}
                  >
                    {nextLabel}
                  </Text>
                )}
              </View>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  flex: { flex: 1 },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
  },
  backButton: {
    paddingVertical: 6,
    paddingRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#000000',
    textAlign: 'left',
    marginLeft: 6,
  },

  progressOuter: {
    height: 10,
    borderRadius: 999,
    marginHorizontal: 20,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  progressFilled: {
    height: '100%',
    backgroundColor: Colors.light.amber,
  },
  progressUnfilled: {
    flex: 1,
    height: '100%',
    backgroundColor: Colors.light.amber,
    opacity: 0.28,
  },

  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
  },

  stepText: {
    ...Typography.caption,
    color: Colors.light.text,
    opacity: 0.75,
    textAlign: 'center',
    marginBottom: 18,
  },

  stepBlock: {
    flex: 1,
  },

  sectionTitle: {
    ...Typography.h2,
    color: Colors.light.amber,
    marginBottom: 6,
  },
  sectionSubtitle: {
    ...Typography.body,
    color: Colors.light.text,
    opacity: 0.85,
    marginBottom: 22,
  },

  label: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 10,
  },

  input: {
    width: '100%',
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.text,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.light.text,
  },
  priceInput: {
    width: 140,
    paddingVertical: 18,
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
  textArea: {
    minHeight: 120,
  },

  inputHelper: {
    ...Typography.caption,
    marginTop: 10,
    color: Colors.light.text,
    opacity: 0.75,
  },

  counterText: {
    ...Typography.caption,
    marginTop: 8,
    color: Colors.light.text,
    opacity: 0.7,
  },

  categoryCounterText: {
    ...Typography.caption,
    marginTop: -5,
    color: Colors.light.text,
    opacity: 0.7,
  },

  typeRow: {
    flexDirection: 'row',
    gap: 14,
  },
  typeCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.text,
    borderRadius: 14,
    backgroundColor: Colors.light.background,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  typeCardSelected: {
    borderColor: Colors.light.amber,
    backgroundColor: Colors.light.amber,
  },
  typeCardText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.light.text,
  },
  typeCardTextSelected: {
    color: Colors.light.background,
  },

  optionCard: {
    borderWidth: 1,
    borderColor: Colors.light.text,
    borderRadius: 14,
    backgroundColor: Colors.light.background,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginTop: 12,
  },
  optionCardSelected: {
    borderColor: Colors.light.amber,
    backgroundColor: Colors.light.amber,
  },
  optionTextCol: {
    flexDirection: 'column',
    gap: 6,
  },
  optionTitle: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.light.text,
  },
  optionTitleSelected: {
    color: Colors.light.background,
  },
  optionSubtitle: {
    ...Typography.caption,
    color: Colors.light.text,
    opacity: 0.75,
  },
  optionSubtitleSelected: {
    color: Colors.light.background,
    opacity: 0.92,
  },
  helperNote: {
    ...Typography.caption,
    marginTop: 10,
    color: Colors.light.text,
    opacity: 0.75,
  },

  removeBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.light.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBadgeText: {
    color: Colors.light.background,
    fontSize: 18,
    lineHeight: 18,
    fontWeight: '700',
  },
  addImageCard: {
    width: 92,
    height: 92,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.light.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addImageText: {
    fontSize: 34,
    fontWeight: '700',
    color: Colors.light.amber,
  },

  uploadCard: {
    borderWidth: 1,
    borderColor: Colors.light.text,
    borderRadius: 14,
    backgroundColor: Colors.light.background,
    paddingVertical: 26,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadIcon: {
    fontSize: 34,
    fontWeight: '700',
    color: Colors.light.text,
  },
  uploadTitle: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.light.text,
  },
  uploadSubtitle: {
    ...Typography.caption,
    color: Colors.light.text,
    opacity: 0.75,
  },

  previewCard: {
    borderWidth: 1,
    borderColor: Colors.light.text,
    borderRadius: 14,
    backgroundColor: Colors.light.background,
    paddingVertical: 18,
    paddingHorizontal: 16,
    marginTop: 16,
    minHeight: 140,
    justifyContent: 'center',
  },
  previewRow: {
    gap: 12,
    alignItems: 'center',
  },
  previewWrap: {
    width: 92,
    height: 92,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.light.text,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  previewIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewIcon: {
    fontSize: 34,
    fontWeight: '700',
    color: Colors.light.text,
    opacity: 0.9,
  },
  previewEmptyTitle: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.light.text,
  },
  previewEmptySubtitle: {
    ...Typography.caption,
    color: Colors.light.text,
    opacity: 0.75,
    textAlign: 'center',
  },

  footer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 8,
  },
  nextButton: {
    width: '100%',
    borderWidth: 2,
    borderColor: Colors.light.amber,
    borderRadius: 999,
    backgroundColor: Colors.light.background,
  },
  nextButtonPressed: {
    backgroundColor: Colors.light.amber,
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  nextButtonInner: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.light.amber,
  },
  nextButtonTextPressed: {
    color: Colors.light.background,
  },
  categoriesScroll: {
    marginTop: 8,
    marginBottom: 16,
    height: 40,
    marginHorizontal: -20,
  },
  categoriesContainer: {
    gap: 10,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  tradeCategoriesScroll: {
    marginTop: 8,
    marginBottom: 16,
    maxHeight: 180,
    marginHorizontal: -20,
  },
  tradeCategoriesContainer: {
    gap: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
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
});
