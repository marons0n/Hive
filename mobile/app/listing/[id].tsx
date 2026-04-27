import {
    View,
    StyleSheet,
    TouchableOpacity,
    Image,
    ScrollView,
    ActivityIndicator,
    Dimensions,
    NativeScrollEvent,
    NativeSyntheticEvent,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack, useFocusEffect } from 'expo-router';
import Toast from 'react-native-toast-message';
import { Menu, Divider } from 'react-native-paper';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { Typography } from '@/constants/typography';

import { useUser } from '../../contexts/UserContext';
import { API_ORIGIN as APP_API_ORIGIN, API_V1_BASE_URL } from '@/constants/api';

const normalizeImageUrl = (url: string | null) => {
    if (!url) return null;
    const baseUrl = APP_API_ORIGIN;
    return url
        .replace('http://localhost:8080', baseUrl)
        .replace('http://127.0.0.1:8080', baseUrl);
};

const formatRelativeTime = (value: string | Date | null | undefined) => {
    if (!value) return '';

    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    const diffMs = Date.now() - date.getTime();
    const diffSec = Math.max(0, Math.floor(diffMs / 1000));
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffMin < 1) return 'Just now';
    if (diffHr < 1) return `${diffMin} min ago`;
    if (diffDay < 1) return `${diffHr} hr${diffHr === 1 ? '' : 's'} ago`;
    if (diffDay < 7) return `${diffDay} day${diffDay === 1 ? '' : 's'} ago`;
    const diffWeek = Math.floor(diffDay / 7);
    if (diffWeek < 5) return `${diffWeek} week${diffWeek === 1 ? '' : 's'} ago`;
    const diffMonth = Math.floor(diffDay / 30);
    if (diffMonth < 12) return `${diffMonth} month${diffMonth === 1 ? '' : 's'} ago`;
    const diffYear = Math.floor(diffDay / 365);
    return `${diffYear} year${diffYear === 1 ? '' : 's'} ago`;
};

const withOpacity = (color: string, alpha: number) => {
    const a = Math.max(0, Math.min(alpha, 1));
    const hex = color.replace('#', '').trim();
    if (hex.length === 6) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        if ([r, g, b].every((v) => Number.isFinite(v))) {
            return `rgba(${r}, ${g}, ${b}, ${a})`;
        }
    }
    return color;
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PAGE_WIDTH = SCREEN_WIDTH - 48; // matches screen paddingHorizontal: 24 on both sides
const CAROUSEL_HEIGHT = 340;

export default function ListingDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useUser();
    const insets = useSafeAreaInsets();

    // Listing detail is designed in the Hive "light" palette (cream background)
    // regardless of device theme.
    const palette = Colors.light;

    const [listing, setListing] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [startingChat, setStartingChat] = useState(false);
    const [isFavorited, setIsFavorited] = useState(false);
    const [ownerMenuVisible, setOwnerMenuVisible] = useState(false);

    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const carouselRef = useRef<ScrollView | null>(null);

    const [offerKind, setOfferKind] = useState<'BUY' | 'TRADE' | null>(null);
    const [offerValue, setOfferValue] = useState('');
    const [openingOfferChat, setOpeningOfferChat] = useState(false);

    const isOwner = Boolean(user?.id && listing?.userId && Number(listing.userId) === Number(user.id));

    const imageUrls = useMemo(() => {
        const imgs: string[] = (listing?.images || [])
            .map((img: any) => normalizeImageUrl(img?.imageUrl) || '')
            .filter(Boolean);
        return imgs;
    }, [listing?.images]);

    const formattedPrice = useMemo(() => {
        const raw = String(listing?.price ?? '').trim();
        if (!raw) return '';
        return raw.startsWith('$') ? raw : `$${raw}`;
    }, [listing?.price]);

    const locationText =
        typeof listing?.location === 'string' && listing.location.trim() && listing.location.trim() !== 'TBD'
            ? listing.location.trim()
            : '';
    const timeText = formatRelativeTime(listing?.createdAt);

    const showTrade = Boolean(listing?.isTradeable);

    const openOfferPanel = (kind: 'BUY' | 'TRADE') => {
        setOfferKind(kind);
        if (kind === 'BUY') {
            setOfferValue(formattedPrice.replace(/^\$/, ''));
        } else {
            setOfferValue('');
        }
    };

    const buildOfferDraft = (kind: 'BUY' | 'TRADE', value: string) => {
        const otherName = String(listing?.userName ?? '').trim().split(' ')[0] || 'there';
        const title = String(listing?.title ?? '').trim();

        if (kind === 'BUY') {
            const cleaned = value.trim();
            const offerPrice = cleaned ? (cleaned.startsWith('$') ? cleaned : `$${cleaned}`) : formattedPrice;
            return `Hi ${otherName}! I'm interested in buying "${title}" for ${offerPrice}. Is it still available?`;
        }

        const items = value.trim() || 'a fair trade';
        return `Hi ${otherName}! I'm interested in trading for "${title}". I can offer: ${items}. Are you open to it?`;
    };

    const continueToInteractWithOffer = async (kind: 'BUY' | 'TRADE') => {
        if (!listing?.userId || openingOfferChat) return;
        if (listing.userId === user?.id) return;

        try {
            setOpeningOfferChat(true);
            const resConv = await fetch(`${API_V1_BASE_URL}/conversations`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otherUserId: Number(listing.userId) }),
            });

            if (!resConv.ok) {
                console.error('Failed to start conversation', await resConv.text());
                return;
            }

            const dataConv = await resConv.json();
            const draftText = buildOfferDraft(kind, offerValue);

            const cleanedVal = offerValue.trim().replace(/^\$/, '');
            const parsedPrice = cleanedVal && !isNaN(Number(cleanedVal)) ? Number(cleanedVal) : undefined;
            const finalPrice = kind === 'BUY' ? (parsedPrice || Number(String(listing.price).replace(/^\$/, ''))) : undefined;

            const offerRes = await fetch(`${API_V1_BASE_URL}/offers`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    listingId: Number(listing.id),
                    offeredPrice: finalPrice,
                    message: draftText, // The interactive module message copy
                }),
            });

            if (!offerRes.ok) {
                const errData = await offerRes.json().catch(() => ({}));
                console.error('Failed to create offer', errData);
                alert(errData.error || 'Failed to create offer');
                return;
            }

            setOfferKind(null);
            setOfferValue('');

            router.push('/(tabs)/chat');
            setTimeout(() => {
                router.push({
                    pathname: '/chat/[id]',
                    params: {
                        id: String(dataConv.id),
                        name: dataConv.otherUser?.name,
                    },
                } as any);
            }, 100);
        } catch (error) {
            console.error('Error starting conversation/offer:', error);
        } finally {
            setOpeningOfferChat(false);
        }
    };

    useEffect(() => {
        if (listing && typeof listing.isFavorited === 'boolean') {
            setIsFavorited(listing.isFavorited);
        }
    }, [listing]);

    const fetchListing = useCallback(async () => {
        if (!id) return;
        try {
            setLoading(true);
            const res = await fetch(`${API_V1_BASE_URL}/listings/${id}`, { credentials: 'include' });
            const data = await res.json();
            if (data) setListing(data);
        } catch (err) {
            console.error('Error fetching listing details:', err);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useFocusEffect(
        useCallback(() => {
            fetchListing();
        }, [fetchListing])
    );

    const handleToggleFavorite = async () => {
        if (!listing?.id) return;

        const newStatus = !isFavorited;
        setIsFavorited(newStatus); // Optimistic UI update

        try {
            if (newStatus) {
                // Add to favorites
                await fetch(`${API_V1_BASE_URL}/favorites`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ listingId: Number(listing.id) }),
                });
            } else {
                // Remove from favorites
                await fetch(`${API_V1_BASE_URL}/favorites/${listing.id}`, {
                    method: 'DELETE',
                    credentials: 'include',
                });
            }
        } catch (error) {
            console.error('Error toggling favorite:', error);
            setIsFavorited(!newStatus); // Revert on failure
        }
    };

    const handleEditListing = () => {
        if (!listing?.id) return;
        router.push({ pathname: '/listing/[id]/edit', params: { id: String(listing.id) } } as any);
    };

    const openOwnerMenu = () => setOwnerMenuVisible(true);
    const closeOwnerMenu = () => setOwnerMenuVisible(false);

    const onEditPress = () => {
        closeOwnerMenu();
        handleEditListing();
    };

    const onDeletePress = () => {
        closeOwnerMenu();
        handleDeleteListing();
    };

    const deleteListing = async () => {
        if (!listing?.id) return;
        try {
            const res = await fetch(`${API_V1_BASE_URL}/listings/${listing.id}`, {
                method: 'DELETE',
                credentials: 'include',
            });

            if (!res.ok) {
                const text = await res.text();
                throw new Error(text || 'Failed to delete listing');
            }

            Toast.show({ type: 'success', text1: 'Deleted', text2: 'Your listing has been deleted.' });
            router.replace('/(tabs)/selling');
        } catch (e: any) {
            console.error('Error deleting listing:', e);
            Toast.show({ type: 'error', text1: 'Error', text2: e?.message || 'Failed to delete listing. Please try again.' });
        }
    };

    const handleDeleteListing = () => {
        Alert.alert('Delete listing?', 'This will remove your listing from the marketplace.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: deleteListing },
        ]);
    };

    const handleMessageUser = async () => {
        if (!listing?.userId) return;

        try {
            setStartingChat(true);
            const res = await fetch(`${API_V1_BASE_URL}/conversations`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otherUserId: Number(listing.userId) }),
            });
            if (res.ok) {
                const data = await res.json();
                router.push('/(tabs)/chat');
                setTimeout(() => {
                    router.push({
                        pathname: '/chat/[id]',
                        params: { id: String(data.id), name: data.otherUser?.name },
                    } as any);
                }, 100);
            } else {
                console.error('Failed to start conversation', await res.text());
            }
        } catch (error) {
            console.error('Error starting conversation:', error);
        } finally {
            setStartingChat(false);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <Stack.Screen options={{ headerShown: false }} />
                <ActivityIndicator size="large" color={palette.amber} />
            </SafeAreaView>
        );
    }

    if (!listing) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <Stack.Screen options={{ headerShown: false }} />
                <ThemedText>Listing not found!</ThemedText>
                <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
                    <ThemedText style={{ color: palette.amber }}>Go Back</ThemedText>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    const scrollToImageIndex = (nextIndex: number) => {
        const safeIndex = Math.max(0, Math.min(nextIndex, Math.max(0, imageUrls.length - 1)));
        setActiveImageIndex(safeIndex);
        carouselRef.current?.scrollTo({ x: safeIndex * PAGE_WIDTH, y: 0, animated: true });
    };

    const handleCarouselScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const x = e.nativeEvent.contentOffset.x;
        const idx = Math.round(x / PAGE_WIDTH);
        if (!Number.isFinite(idx)) return;
        setActiveImageIndex(Math.max(0, Math.min(idx, Math.max(0, imageUrls.length - 1))));
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

            <ScrollView
                contentContainerStyle={[styles.scrollContent, { paddingBottom: showTrade ? 140 : 120 }]}
                showsVerticalScrollIndicator={false}
            >
                {/* Image carousel */}
                <View style={styles.carouselWrap}>
                    {imageUrls.length > 0 ? (
                        <ScrollView
                            ref={(node) => {
                                carouselRef.current = node;
                            }}
                            horizontal
                            pagingEnabled
                            onMomentumScrollEnd={handleCarouselScroll}
                            nestedScrollEnabled
                            directionalLockEnabled
                            showsHorizontalScrollIndicator={false}
                            style={styles.carousel}
                        >
                            {imageUrls.map((uri, idx) => (
                                <View key={`${uri}-${idx}`} style={[styles.carouselPage, { width: PAGE_WIDTH }]}>
                                    <Image source={{ uri }} style={styles.carouselImage} />
                                </View>
                            ))}
                        </ScrollView>
                    ) : (
                        <View style={[styles.carouselFallback, { backgroundColor: palette.muted }]} />
                    )}

                    {/* Floating header buttons */}
                    <View style={styles.floatingHeaderRow} pointerEvents="box-none">
                        <TouchableOpacity
                            onPress={() => router.back()}
                            activeOpacity={0.85}
                            style={[styles.floatingIconButton, { backgroundColor: palette.surface }]}
                            accessibilityLabel="Back"
                        >
                            <IconSymbol name="chevron.left" size={26} color={palette.amber} />
                        </TouchableOpacity>

                        <View style={styles.floatingHeaderRight}>
                            {isOwner ? (
                                <Menu
                                    visible={ownerMenuVisible}
                                    onDismiss={closeOwnerMenu}
                                    contentStyle={{ backgroundColor: '#fff', borderRadius: 16 }}
                                    anchor={
                                        <TouchableOpacity
                                            onPress={openOwnerMenu}
                                            activeOpacity={0.85}
                                            style={[styles.floatingIconButton, { backgroundColor: palette.surface }]}
                                            accessibilityLabel="Edit or delete listing"
                                        >
                                            <IconSymbol name="pencil" size={22} color={palette.amber} />
                                        </TouchableOpacity>
                                    }
                                >
                                    <Menu.Item onPress={onEditPress} title="Edit" titleStyle={{ fontSize: 18, fontWeight: '700', color: '#000' }} />
                                    <Divider />
                                    <Menu.Item onPress={onDeletePress} title="Delete" titleStyle={{ fontSize: 18, fontWeight: '700', color: '#d32f2f' }} />
                                </Menu>
                            ) : (
                                <TouchableOpacity
                                    onPress={handleToggleFavorite}
                                    activeOpacity={0.85}
                                    style={[styles.floatingIconButton, { backgroundColor: palette.surface }]}
                                    accessibilityLabel={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                                >
                                    <IconSymbol name="heart.fill" size={24} color={isFavorited ? palette.amber : palette.icon} />
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>

                    {/* Carousel counter */}
                    {imageUrls.length > 1 ? (
                        <View style={[styles.carouselCounter, { backgroundColor: palette.icon }]}>
                            <ThemedText style={[styles.carouselCounterText, { color: palette.surface }]}>
                                {`${activeImageIndex + 1}/${imageUrls.length}`}
                            </ThemedText>
                        </View>
                    ) : null}
                </View>

                {/* Dots */}
                {imageUrls.length > 1 ? (
                    <View style={styles.dotsRow}>
                        {imageUrls.slice(0, 10).map((_, idx) => (
                            <View
                                key={`dot-${idx}`}
                                style={[
                                    styles.dot,
                                    {
                                        backgroundColor: idx === activeImageIndex ? palette.amber : palette.icon,
                                        opacity: idx === activeImageIndex ? 1 : 0.25,
                                    },
                                ]}
                            />
                        ))}
                    </View>
                ) : (
                    <View style={{ height: 10 }} />
                )}

                {/* Title and Price */}
                <ThemedText style={[styles.title, { color: palette.text }]}>{listing.title}</ThemedText>

                <View style={styles.priceRow}>
                    <ThemedText style={[styles.price, { color: palette.amber }]}>{formattedPrice}</ThemedText>
                    {showTrade ? (
                        <View style={[styles.tradePill, { borderColor: palette.amber }]}
                        >
                            <ThemedText style={[styles.tradePillText, { color: palette.amber }]}>Open to Trade</ThemedText>
                        </View>
                    ) : null}
                </View>

                {(locationText || timeText) ? (
                    <View style={styles.metaRow}>
                        {locationText ? (
                            <ThemedText style={[styles.metaText, { color: palette.icon }]}>{locationText}</ThemedText>
                        ) : null}
                        {locationText && timeText ? (
                            <ThemedText style={[styles.metaText, { color: palette.icon }]}>{' • '}</ThemedText>
                        ) : null}
                        {timeText ? (
                            <ThemedText style={[styles.metaText, { color: palette.icon }]}>{timeText}</ThemedText>
                        ) : null}
                    </View>
                ) : null}

                {/* User Info */}
                <View style={[styles.userCard, { backgroundColor: palette.surface, borderColor: palette.icon }]}>
                    <TouchableOpacity
                        style={styles.userLeft}
                        onPress={() => router.push({ pathname: '/account/profile', params: { userId: listing.userId } })}
                        activeOpacity={0.85}
                    >
                        <View
                            style={[
                                styles.userAvatar,
                                {
                                    backgroundColor: listing.userProfilePicture
                                        ? palette.surface
                                        : withOpacity(palette.icon, 0.2),
                                },
                            ]}
                        >
                            {listing.userProfilePicture ? (
                                <Image source={{ uri: listing.userProfilePicture }} style={styles.userAvatarImage} />
                            ) : (
                                <ThemedText style={[styles.userInitial, { color: palette.text }]}>
                                    {String(listing.userName || 'U').trim().charAt(0).toUpperCase()}
                                </ThemedText>
                            )}
                        </View>
                        <View style={styles.userTextCol}>
                            <ThemedText style={[styles.userName, { color: palette.text }]}>{listing.userName}</ThemedText>
                            {typeof listing.userRating === 'number' ? (
                                <View style={styles.userMetaRow}>
                                    <ThemedText style={[styles.userMetaText, { color: palette.icon }]}>★</ThemedText>
                                    <ThemedText style={[styles.userMetaText, { color: palette.icon }]}>
                                        {` ${listing.userRating.toFixed(1)}`}
                                    </ThemedText>
                                </View>
                            ) : null}
                        </View>
                    </TouchableOpacity>
                    {listing.userId !== user?.id && (
                        <TouchableOpacity
                            style={[styles.messageButton, { backgroundColor: palette.amber }]}
                            onPress={handleMessageUser}
                            disabled={startingChat}
                            activeOpacity={0.85}
                        >
                            {startingChat ? (
                                <ActivityIndicator size="small" color={palette.surface} />
                            ) : (
                                <View style={styles.messageButtonInner}>
                                    <IconSymbol name="bubble.left.fill" size={18} color={palette.surface} />
                                    <ThemedText style={[styles.messageButtonText, { color: palette.surface }]}>Message</ThemedText>
                                </View>
                            )}
                        </TouchableOpacity>
                    )}
                </View>

                {/* Description */}
                <ThemedText style={[styles.sectionTitle, { color: palette.text }]}>Description</ThemedText>
                <ThemedText style={[styles.description, { color: palette.text }]}>{listing.description}</ThemedText>

                {showTrade ? (
                    <>
                        <ThemedText style={[styles.sectionTitle, { color: palette.text }]}>Interested in Trading For</ThemedText>
                        {listing.tradePreferences && listing.tradePreferences.length > 0 ? (
                            <View style={styles.tradeCategoriesContainer}>
                                {listing.tradePreferences.map((cat: any) => (
                                    <View key={cat.id} style={[styles.tradeCategoryPill, { borderColor: palette.amber }]}>
                                        <ThemedText style={[styles.tradeCategoryText, { color: palette.amber }]}>{cat.name}</ThemedText>
                                    </View>
                                ))}
                            </View>
                        ) : (
                            <View
                                style={[
                                    styles.tradeInterestBox,
                                    {
                                        borderColor: palette.icon,
                                        backgroundColor: palette.surface,
                                    },
                                ]}
                            >
                                <ThemedText style={[styles.tradeInterestText, { color: palette.icon }]}>No trade preferences listed</ThemedText>
                            </View>
                        )}
                    </>
                ) : null}
            </ScrollView>

            {/* Sticky action bar */}
            {!isOwner ? (
                <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={0}
                style={[
                    styles.actionBar,
                    {
                        backgroundColor: palette.background,
                        borderTopColor: palette.icon,
                        paddingBottom: Math.max(18, insets.bottom + 12),
                    },
                ]}
            >
                {offerKind ? (
                    <View style={styles.offerPanel}>
                        <ThemedText style={[styles.offerTitle, { color: palette.text }]}>
                            {offerKind === 'BUY' ? 'Counter Offer Price' : 'Items You\'d Trade'}
                        </ThemedText>
                        <TextInput
                            value={offerValue}
                            onChangeText={setOfferValue}
                            style={[styles.offerInput, { borderColor: palette.amber, color: palette.text, backgroundColor: palette.surface }]}
                            keyboardType={offerKind === 'BUY' ? 'numeric' : 'default'}
                            placeholder={offerKind === 'BUY' ? 'Enter price (optional)' : 'Enter items (optional)'}
                            placeholderTextColor={palette.icon}
                            multiline={offerKind === 'TRADE'}
                        />
                        <ThemedText style={[styles.offerHint, { color: palette.icon }]}>Nothing sends until you tap Send.</ThemedText>

                        <View style={styles.actionRow}>
                            <TouchableOpacity
                                style={[styles.tradeButton, { borderColor: palette.amber }]}
                                activeOpacity={0.85}
                                onPress={() => {
                                    setOfferKind(null);
                                    setOfferValue('');
                                }}
                            >
                                <ThemedText style={[styles.tradeButtonText, { color: palette.amber }]}>Cancel</ThemedText>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.buyButton, { backgroundColor: palette.amber, borderColor: palette.amber, opacity: openingOfferChat ? 0.7 : 1 }]}
                                activeOpacity={0.85}
                                onPress={() => continueToInteractWithOffer(offerKind)}
                                disabled={openingOfferChat}
                            >
                                {openingOfferChat ? (
                                    <ActivityIndicator size="small" color={palette.surface} />
                                ) : (
                                    <ThemedText style={[styles.buyButtonText, { color: palette.surface }]}>Continue</ThemedText>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                ) : (
                    <View style={styles.actionRow}>
                        <TouchableOpacity
                            style={[styles.buyButton, { backgroundColor: palette.amber, borderColor: palette.amber }]}
                            activeOpacity={0.85}
                            onPress={() => openOfferPanel('BUY')}
                            disabled={listing.userId === user?.id}
                        >
                            <ThemedText style={[styles.buyButtonText, { color: palette.surface }]}>Buy</ThemedText>
                        </TouchableOpacity>

                        {showTrade ? (
                            <TouchableOpacity
                                style={[styles.tradeButton, { borderColor: palette.amber }]}
                                activeOpacity={0.85}
                                onPress={() => openOfferPanel('TRADE')}
                                disabled={listing.userId === user?.id}
                            >
                                <ThemedText style={[styles.tradeButtonText, { color: palette.amber }]}>Trade</ThemedText>
                            </TouchableOpacity>
                        ) : null}
                    </View>
                )}
                </KeyboardAvoidingView>
            ) : null}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    scrollContent: {
    floatingHeaderRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
        paddingHorizontal: 24,
    },

    carouselWrap: {
        height: CAROUSEL_HEIGHT,
        borderRadius: 24,
        overflow: 'hidden',
        marginTop: 8,
        marginBottom: 14,
    },
    carousel: {
        flex: 1,
    },
    carouselPage: {
        height: CAROUSEL_HEIGHT,
        justifyContent: 'center',
        alignItems: 'center',
    },
    carouselImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    carouselFallback: {
        width: '100%',
        height: CAROUSEL_HEIGHT,
    },

    floatingHeaderRow: {
        position: 'absolute',
        top: 14,
        left: 14,
        right: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    floatingIconButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 2,
    },

    carouselArrowLeft: {
        position: 'absolute',
        left: 14,
        top: CAROUSEL_HEIGHT / 2 - 20,
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 2,
    },
    carouselArrowRight: {
        position: 'absolute',
        right: 14,
        top: CAROUSEL_HEIGHT / 2 - 20,
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 2,
    },
    carouselCounter: {
        position: 'absolute',
        right: 14,
        bottom: 14,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 999,
        opacity: 0.9,
    },
    carouselCounterText: {
        ...Typography.caption,
        fontWeight: '700',
        opacity: 1,
    },

    dotsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        marginBottom: 18,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },

    title: {
        ...Typography.h1,
        fontSize: 30,
        lineHeight: 36,
        marginBottom: 10,
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        marginBottom: 10,
    },
    price: {
        fontFamily: Typography.h1.fontFamily,
        fontSize: 44,
        lineHeight: 52,
        fontWeight: '700',
    },
    tradePill: {
        borderWidth: 1,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 999,
    },
    tradePillText: {
        ...Typography.body,
        fontWeight: '600',
    },

    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 18,
    },
    metaText: {
        ...Typography.body,
        fontSize: 15,
        fontWeight: '500',
        opacity: 0.9,
    },

    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderRadius: 18,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 22,
    },
    userLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 12,
    },
    userAvatar: {
        width: 46,
        height: 46,
        borderRadius: 23,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
        overflow: 'hidden',
    },
    userAvatarImage: {
        width: '100%',
        height: '100%',
    },
    userInitial: {
        ...Typography.h2,
        fontSize: 18,
        fontWeight: '700',
    },
    userTextCol: {
        flex: 1,
        gap: 4,
    },
    userName: {
        ...Typography.body,
        fontWeight: '700',
    },
    userMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userMetaText: {
        ...Typography.caption,
        fontWeight: '700',
        opacity: 0.85,
    },
    messageButton: {
        paddingHorizontal: 16,
        height: 44,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
    },
    messageButtonInner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    messageButtonText: {
        ...Typography.body,
        fontWeight: '700',
    },

    sectionTitle: {
        ...Typography.h2,
        marginTop: 8,
        marginBottom: 10,
    },
    description: {
        ...Typography.body,
        lineHeight: 26,
        opacity: 0.95,
        marginBottom: 18,
    },

    tradeInterestBox: {
        borderWidth: 1,
        borderRadius: 18,
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginBottom: 24,
    },
    tradeInterestText: {
        ...Typography.body,
        lineHeight: 24,
    },
    tradeCategoriesContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 24,
    },
    tradeCategoryPill: {
        borderWidth: 1.5,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: '#FFF',
    },
    tradeCategoryText: {
        ...Typography.body,
        fontSize: 14,
        fontWeight: '600',
    },

    actionBar: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 24,
        paddingTop: 14,
        paddingBottom: 22,
        borderTopWidth: 1,
        opacity: 0.98,
    },
    offerPanel: {
        gap: 10,
        paddingBottom: 6,
    },
    offerTitle: {
        ...Typography.h2,
        fontSize: 18,
    },
    offerInput: {
        borderWidth: 1,
        borderRadius: 18,
        paddingHorizontal: 14,
        paddingVertical: 12,
        minHeight: 48,
        ...Typography.body,
    },
    offerHint: {
        ...Typography.caption,
        fontWeight: '600',
    },
    actionRow: {
        flexDirection: 'row',
        gap: 16,
    },
    buyButton: {
        flex: 1,
        height: 62,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
    },
    buyButtonText: {
        ...Typography.h2,
        fontSize: 18,
        fontWeight: '800',
    },
    tradeButton: {
        flex: 1,
        height: 62,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        backgroundColor: 'transparent',
    },
    tradeButtonText: {
        ...Typography.h2,
        fontSize: 18,
        fontWeight: '800',
    },
});
