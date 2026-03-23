import React from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Dimensions, ActionSheetIOS } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';

const { width } = Dimensions.get('window');

// Mock data
const MOCK_ACTIVE_LISTINGS = [
    { id: '1', title: 'Product 1', price: '$45' },
    { id: '2', title: 'Product 1', price: '$45' },
];

const MOCK_INACTIVE_LISTINGS = [
    { id: '3', title: 'Product 1', price: '$45' },
];

export default function SellingScreen() {
    const router = useRouter();

    const renderItem = (item: any, isSold = false) => (
        <TouchableOpacity key={item.id} style={styles.itemContainer} activeOpacity={0.8}>
            <View style={[styles.imagePlaceholder, isSold && styles.imagePlaceholderSold]}>
                {isSold && <Text style={styles.soldText}>Sold!</Text>}
            </View>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <Text style={styles.itemPrice}>{item.price}</Text>
        </TouchableOpacity>
    );

    const handleAddPress = () => {
        ActionSheetIOS.showActionSheetWithOptions(
            {
                options: ['Cancel', 'Create New Product', 'Create New Service'],
                cancelButtonIndex: 0,
            },
            (buttonIndex) => {
                if (buttonIndex === 1) {
                    router.push('/listing/create-product');
                } else if (buttonIndex === 2) {
                    router.push('/listing/create-service');
                }
            }
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.headerRow}>
                    <Text style={styles.pageTitle}>Your Listings</Text>
                    <TouchableOpacity
                        style={styles.addButton}
                        activeOpacity={0.8}
                        onPress={handleAddPress}
                    >
                        <Text style={styles.addButtonText}>Add New</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionHeader}>Active</Text>
                    <TouchableOpacity onPress={() => router.push('/listing/drafts')}>
                        <Text style={styles.viewDraftsText}>View drafts</Text>
                    </TouchableOpacity>
                </View>
                <View style={styles.grid}>
                    {MOCK_ACTIVE_LISTINGS.map(item => renderItem(item, false))}
                </View>

                <View style={styles.divider} />

                <Text style={styles.sectionHeader}>Inactive</Text>
                <View style={styles.grid}>
                    {MOCK_INACTIVE_LISTINGS.map(item => renderItem(item, true))}
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const itemWidth = (width - 40 - 15) / 2; // 40 horizontal padding, 15 gap

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 100, // accommodate for absolute bottom tab bar
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    pageTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#000',
    },
    addButton: {
        backgroundColor: '#F4B400',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    addButtonText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '600',
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionHeader: {
        fontSize: 20,
        fontWeight: '400',
        color: '#000',
    },
    viewDraftsText: {
        fontSize: 15,
        color: '#666',
        textDecorationLine: 'underline',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 15,
    },
    itemContainer: {
        width: itemWidth,
        marginBottom: 10,
    },
    imagePlaceholder: {
        width: itemWidth,
        height: itemWidth,
        backgroundColor: '#D9D9D9',
        borderRadius: 16,
        marginBottom: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    imagePlaceholderSold: {
        backgroundColor: '#AFAFAF',
    },
    soldText: {
        fontSize: 16,
        color: '#000',
        fontWeight: '500',
    },
    itemTitle: {
        fontSize: 15,
        color: '#000',
        marginBottom: 4,
        fontWeight: '400',
    },
    itemPrice: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#000',
    },
    divider: {
        height: 1,
        backgroundColor: '#EAEAEA',
        marginVertical: 16,
    },
});
