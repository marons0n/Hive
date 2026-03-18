import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';

export default function ChatDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; name?: string }>();

  // Follow Figma (force the light palette for now).
  const backgroundColor = Colors.light.screenBackground;
  const ink = Colors.light.ink;
  const accent = Colors.light.accent;

  const secondaryText = useMemo(() => 'rgba(20, 20, 19, 0.6)', []);
  const dividerColor = useMemo(() => 'rgba(20, 20, 19, 0.15)', []);

  const chatName = typeof params.name === 'string' && params.name.trim() ? params.name : 'Chat';

  const [draft, setDraft] = useState(
    'I live in Lower Cents. Message me when you are here!'
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.backButton, { backgroundColor: '#ffffff' }]}
            hitSlop={10}
            activeOpacity={0.85}
          >
            <IconSymbol name="chevron.left" size={22} color={ink} />
          </TouchableOpacity>

          <ThemedText style={[styles.chatWith, { color: secondaryText }]}>Chat with</ThemedText>
        </View>

        <View style={styles.titleBlock}>
          <ThemedText style={[styles.title, { color: ink }]}>{chatName}</ThemedText>
        </View>

        <View style={[styles.divider, { backgroundColor: dividerColor }]} />

        <ScrollView
          style={styles.messages}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.timestampRow}>
            <ThemedText style={[styles.timestamp, { color: secondaryText }]}>3:16 PM</ThemedText>
          </View>

          <View style={[styles.bubbleLeft, { borderColor: accent }]}>
            <ThemedText style={[styles.bubbleText, { color: ink }]}>Im Interested in this product</ThemedText>
          </View>

          <View style={[styles.bubbleRight, { backgroundColor: accent }]}>
            <ThemedText style={[styles.bubbleText, { color: ink }]}>
              I am available for pick up{'\n'}tomorrow in the afternoon.{'\n'}Cash or Venmo is best
            </ThemedText>
          </View>

          <View style={[styles.bubbleLeft, { borderColor: accent }]}>
            <ThemedText style={[styles.bubbleText, { color: ink }]}>See you then!</ThemedText>
          </View>
        </ScrollView>

        <View style={styles.composerRow}>
          <View style={[styles.inputContainer, { backgroundColor: '#ffffff', borderColor: dividerColor }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              style={[styles.input, { color: ink }]}
              multiline
              placeholder=""
              placeholderTextColor={secondaryText}
            />
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.sendButton, { backgroundColor: accent }]}
          >
            <IconSymbol name="paperplane.fill" size={18} color={ink} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 6,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  chatWith: {
    marginLeft: 'auto',
    fontSize: 14,
    fontWeight: '600',
  },
  titleBlock: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
    alignItems: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 12,
  },
  timestampRow: {
    alignItems: 'center',
    paddingBottom: 2,
  },
  timestamp: {
    fontSize: 12,
    fontWeight: '600',
  },
  bubbleLeft: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
    maxWidth: '78%',
  },
  bubbleRight: {
    alignSelf: 'flex-end',
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
    maxWidth: '78%',
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  inputContainer: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    maxHeight: 140,
  },
  input: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    padding: 0,
    margin: 0,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
