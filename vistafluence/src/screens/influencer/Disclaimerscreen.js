import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, Linking, Alert,
} from 'react-native';
import { useTheme } from '../../context/Themecontext';

// ===== CONFIG =====
const APP_NAME    = 'Vistafluence';
const LEGAL_EMAIL = 'legal@vistafluence.com'; // replace

const DISCLAIMERS = [
  {
    icon: '💰',
    title: 'No Earnings Guarantee',
    content:
      `Registering on ${APP_NAME} or creating a profile does not guarantee any income. Collaborations and earnings depend on your performance, your reach and the decisions of brands. We do not promise any specific earnings.`,
  },
  {
    icon: '🤝',
    title: 'Third-Party Relationships',
    content:
      `${APP_NAME} is only a platform that connects brands and influencers. We are not directly responsible for any deal, payment dispute or agreement. These are relationships between the parties involved.`,
  },
  {
    icon: '📊',
    title: 'Accuracy of Information',
    content:
      `Follower counts, engagement rates and other statistics shown on the platform are provided by users. ${APP_NAME} does not independently verify these numbers, so please do your own due diligence.`,
  },
  {
    icon: '🔒',
    title: 'Data Security',
    content:
      'We do our best to keep your data secure, but no method of transmission over the internet is 100% secure. Please do not share sensitive financial information on the platform.',
  },
  {
    icon: '⚖️',
    title: 'Legal Compliance',
    content:
      `You are responsible for the legal aspects of your content and collaborations, such as ASCI guidelines, tax obligations and sponsored content disclosure. ${APP_NAME} does not provide legal advice.`,
  },
  {
    icon: '🌐',
    title: 'External Links',
    content:
      'We are not responsible for the content of external links in the app, such as social media profiles and websites. Third-party sites may have their own privacy policies.',
  },
  {
    icon: '🔄',
    title: 'Service Changes',
    content:
      `${APP_NAME} may change or discontinue its features, pricing or services at any time without prior notice. We are not liable for any losses resulting from such changes.`,
  },
  {
    icon: '🧑‍⚖️',
    title: 'Limitation of Liability',
    content:
      `To the maximum extent permitted by law, ${APP_NAME}'s total liability will not exceed the fees you paid us in the last 3 months. We are not liable for indirect or consequential damages.`,
  },
];

export default function DisclaimerScreen({ navigation }) {
  const { G } = useTheme();
  const s = makeStyles(G);

  const emailLegal = async () => {
    try {
      await Linking.openURL(`mailto:${LEGAL_EMAIL}`);
    } catch {
      Alert.alert('Error', 'Could not open your email app.');
    }
  };

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={s.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={s.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Disclaimer</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 50 }}>

        {/* Warning Hero */}
        <View style={s.warningCard}>
          <Text style={{ fontSize: 40, marginBottom: 10 }}>⚠️</Text>
          <Text style={s.warningTitle}>Important Disclaimer</Text>
          <Text style={s.warningText}>
            Please read this disclaimer carefully before using the app. It contains important
            information about your rights and responsibilities.
          </Text>
        </View>

        {/* Disclaimer Items */}
        {DISCLAIMERS.map((item) => (
          <View key={item.title} style={s.card}>
            <View style={s.cardHeader}>
              <View style={s.cardIcon}>
                <Text style={{ fontSize: 20 }}>{item.icon}</Text>
              </View>
              <Text style={s.cardTitle}>{item.title}</Text>
            </View>
            <Text style={s.cardContent}>{item.content}</Text>
          </View>
        ))}

        {/* Acknowledgement */}
        <View style={s.ackCard}>
          <Text style={s.ackTitle}>✅ Acknowledgement</Text>
          <Text style={s.ackText}>
            By using {APP_NAME}, you confirm that you have read and understood this disclaimer.
            If you have any questions, contact us at:
          </Text>
          <TouchableOpacity onPress={emailLegal} activeOpacity={0.7}>
            <Text style={s.ackLink}>{LEGAL_EMAIL}</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
}

const makeStyles = (G) => StyleSheet.create({
  container:    { flex: 1, backgroundColor: G.bg },
  header:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: G.borderAlt },
  backBtn:      { width: 40, height: 40, justifyContent: 'center' },
  backIcon:     { fontSize: 20, color: G.gold },
  headerTitle:  { fontSize: 18, fontWeight: '700', color: G.text },
  warningCard:  { backgroundColor: 'rgba(239,68,68,0.08)', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(239,68,68,0.25)', padding: 24, alignItems: 'center', marginBottom: 16 },
  warningTitle: { fontSize: 20, fontWeight: '900', color: G.red, marginBottom: 8 },
  warningText:  { fontSize: 13, color: G.textSub, textAlign: 'center', lineHeight: 20 },
  card:         { backgroundColor: G.bgCard, borderRadius: 14, borderWidth: 1, borderColor: G.borderAlt, padding: 16, marginBottom: 10 },
  cardHeader:   { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  cardIcon:     { width: 40, height: 40, borderRadius: 12, backgroundColor: G.goldFaint, justifyContent: 'center', alignItems: 'center' },
  cardTitle:    { fontSize: 14, fontWeight: '800', color: G.text, flex: 1 },
  cardContent:  { fontSize: 13, color: G.textSub, lineHeight: 21 },
  ackCard:      { backgroundColor: 'rgba(34,197,94,0.08)', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(34,197,94,0.25)', padding: 18, marginTop: 6 },
  ackTitle:     { fontSize: 14, fontWeight: '700', color: G.green, marginBottom: 8 },
  ackText:      { fontSize: 13, color: G.textSub, lineHeight: 20 },
  ackLink:      { fontSize: 14, color: G.gold, fontWeight: '700', marginTop: 6 },
});