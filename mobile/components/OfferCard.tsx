import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
import { ThemedText } from './themed-text';
import { Colors } from '@/constants/theme';
import { useUser } from '../contexts/UserContext';
import { IconSymbol } from './ui/icon-symbol';
import { API_ORIGIN } from '@/constants/api';

const API_BASE_URL = API_ORIGIN;

type OfferCardProps = {
  offerId: number | null;
  messageType: string;
  content: string;
  isMe: boolean;
  isCompact?: boolean;
};

export function OfferCard({ offerId, messageType, content, isMe, isCompact }: OfferCardProps) {
  const { user } = useUser();
  const [offer, setOffer] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [counterMode, setCounterMode] = useState(false);
  const [counterPrice, setCounterPrice] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const palette = Colors.light;

  const fetchOffer = async () => {
    if (!offerId) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/offers/${offerId}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setOffer(data);
      }
    } catch (e) {
      console.error('Failed to fetch offer details', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isCompact) return;
    fetchOffer();
    const interval = setInterval(fetchOffer, 5000); // Poll every 5s while in view
    return () => clearInterval(interval);
  }, [offerId, isCompact]);

  if (!offerId) {
    return (
      <View style={[styles.container, isMe ? styles.alignRight : styles.alignLeft]}>
        <ThemedText style={{ color: palette.text }}>{content}</ThemedText>
      </View>
    );
  }

  if (isCompact) {
    return (
      <View style={[styles.compactContainer, isMe ? styles.alignRight : styles.alignLeft]}>
         <IconSymbol name="bag.fill" size={14} color={palette.icon} style={{ marginRight: 6 }} />
         <ThemedText style={{ color: palette.text, fontSize: 13, fontWeight: '500' }}>{content}</ThemedText>
      </View>
    );
  }

  const handleAction = async (action: 'ACCEPT' | 'REJECT' | 'COUNTER', newPrice?: number) => {
    Keyboard.dismiss();
    setActionLoading(true);
    try {
      const payload: any = { action };
      if (action === 'COUNTER') {
        if (!newPrice) throw new Error('A valid price is required to counter.');
        payload.newPrice = newPrice;
      }
      
      const res = await fetch(`${API_BASE_URL}/api/v1/offers/${offerId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setCounterMode(false);
        setCounterPrice('');
        await fetchOffer();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to update offer');
      }
    } catch (e: any) {
      alert(e.message || 'Error occurred');
    } finally {
        setActionLoading(false);
    }
  };

  const handleMarkCompleted = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/offers/${offerId}/complete`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) await fetchOffer();
      else alert('Failed to finalize sale');
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && !offer) {
      return (
          <View style={[styles.container, isMe ? styles.alignRight : styles.alignLeft, { backgroundColor: palette.surface }]}>
             <ActivityIndicator size="small" color={palette.amber} />
          </View>
      );
  }

  if (!offer) {
     return (
        <View style={[styles.container, isMe ? styles.alignRight : styles.alignLeft, { borderColor: palette.icon, borderWidth: 1 }]}>
           <ThemedText style={{ color: palette.icon }}>Offer unavailable</ThemedText>
        </View>
     );
  }

  const isSeller = user?.id === offer.sellerId;
  const isBuyer = user?.id === offer.buyerId;

  // Derive card styling based on state
  let cardBg = '#ffffff';
  let cardBorder = palette.icon;
  let titleColor = palette.text;
  let titleText = content;

  if (offer.status === 'ACCEPTED') {
      cardBg = '#E8F5E9'; // Light green
      cardBorder = '#4CAF50';
      titleText = `Sale Pending: $${offer.offeredPrice}`;
  } else if (offer.status === 'COMPLETED') {
      cardBg = '#F3F4F6';
      cardBorder = '#9CA3AF';
      titleText = `Sale Completed for $${offer.offeredPrice}`;
  } else if (offer.status === 'REJECTED' || offer.status === 'CANCELLED') {
      cardBg = '#FEF2F2';
      cardBorder = '#FC8181';
      titleText = 'Offer Declined';
  } else if (offer.status === 'COUNTERED') {
      cardBorder = palette.amber;
      titleText = `Counter Offer: $${offer.offeredPrice}`;
  } else if (offer.status === 'PENDING') {
      cardBorder = palette.amber;
      titleText = `Offer Sent: $${offer.offeredPrice}`;
  }

  const showActions = (offer.status === 'PENDING' || offer.status === 'COUNTERED');
  
  // Logic: The person receiving the offer is the ONLY one who can act on it
  // For PENDING: Seller must act.
  // For COUNTERED: Depends on who sent the last message. (Using isMe to hide actions if they sent it)
  const canAct = !isMe && showActions;

  return (
    <View style={[styles.container, isMe ? styles.alignRight : styles.alignLeft, { backgroundColor: cardBg, borderColor: cardBorder }]}>
       
       <View style={{ marginBottom: 12 }}>
          <ThemedText style={[styles.title, { color: titleColor }]}>{titleText}</ThemedText>
          <ThemedText style={[styles.subtitle, { color: palette.icon }]}>
              {offer.listing?.title}
          </ThemedText>
       </View>

       {canAct && !counterMode && (
          <View style={styles.buttonRow}>
            <TouchableOpacity style={[styles.actButton, { backgroundColor: palette.amber }]} onPress={() => handleAction('ACCEPT')} disabled={actionLoading}>
               {actionLoading ? <ActivityIndicator size="small" color="#fff" /> : <ThemedText style={styles.btnTextWhite}>Accept</ThemedText>}
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actButton, { borderColor: palette.amber, borderWidth: 1 }]} onPress={() => setCounterMode(true)}>
               <ThemedText style={[styles.btnTextBlack, { color: palette.amber }]}>Counter</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actButton, { borderColor: palette.icon, borderWidth: 1 }]} onPress={() => handleAction('REJECT')} disabled={actionLoading}>
               <ThemedText style={[styles.btnTextBlack, { color: palette.text }]}>Decline</ThemedText>
            </TouchableOpacity>
          </View>
       )}

       {canAct && counterMode && (
         <View style={styles.counterWrap}>
           <ThemedText style={{ color: palette.text, fontWeight: '600', marginBottom: 8 }}>Your Counter Offer:</ThemedText>
           <TextInput
              style={[styles.input, { borderColor: palette.amber, color: palette.text }]}
              placeholder="$0.00"
              keyboardType="numeric"
              value={counterPrice}
              onChangeText={setCounterPrice}
           />
           <View style={styles.buttonRow}>
             <TouchableOpacity style={[styles.actButton, { backgroundColor: palette.amber }]} onPress={() => handleAction('COUNTER', Number(counterPrice))} disabled={actionLoading}>
               {actionLoading ? <ActivityIndicator size="small" color="#fff" /> : <ThemedText style={styles.btnTextWhite}>Send</ThemedText>}
             </TouchableOpacity>
             <TouchableOpacity style={[styles.actButton, { borderColor: palette.icon, borderWidth: 1 }]} onPress={() => setCounterMode(false)}>
               <ThemedText style={[styles.btnTextBlack, { color: palette.text }]}>Cancel</ThemedText>
             </TouchableOpacity>
           </View>
         </View>
       )}

       {!canAct && showActions && (
          <View style={{ paddingTop: 8, borderTopWidth: 1, borderTopColor: palette.icon }}>
             <ThemedText style={{ color: palette.icon, fontSize: 13, textAlign: 'center' }}>
                 Waiting for {isMe ? 'response' : 'you'}...
             </ThemedText>
          </View>
       )}

       {offer.status === 'ACCEPTED' && isSeller && (
          <View style={{ marginTop: 10 }}>
             <TouchableOpacity style={[styles.actButton, { backgroundColor: '#4CAF50', width: '100%' }]} onPress={handleMarkCompleted} disabled={actionLoading}>
                {actionLoading ? <ActivityIndicator size="small" color="#fff" /> : <ThemedText style={styles.btnTextWhite}>Confirm Cash Exchanged</ThemedText>}
             </TouchableOpacity>
          </View>
       )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    marginVertical: 4,
    maxWidth: '85%',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    elevation: 2,
  },
  compactContainer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    backgroundColor: '#f9f9f9',
    marginVertical: 4,
    maxWidth: '75%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  alignLeft: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  alignRight: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: 'column',
    gap: 8,
    marginTop: 8,
  },
  actButton: {
    paddingVertical: 10,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnTextWhite: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  btnTextBlack: {
    fontWeight: '700',
    fontSize: 13,
  },
  counterWrap: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 8,
    backgroundColor: '#fff',
  }
});
