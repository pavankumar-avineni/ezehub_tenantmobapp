import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  Alert,
  Image,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../stores/authStore';
import api from '../services/api';
import RevealCard from '../components/RevealCard';

// The front page always uses the signature palette, independent of the light/dark setting:
// a white page, black type and gold accents.
const P = {
  bg: '#FFFFFF',
  ink: '#0A0A0A', // text and icons placed on gold
  panel: '#FFFFFF',
  card: '#FBFAF6',
  cardBorder: '#EDE6D4',
  surface2: '#F5F1E6',
  input: '#FAF8F2',
  inputBorder: '#E6DECA',
  gold: '#D4AF37', // fills: buttons, badges, dividers
  goldText: '#A47E22', // gold used as text on white, darker for contrast
  goldSoft: 'rgba(212, 175, 55, 0.12)',
  goldLine: 'rgba(184, 145, 47, 0.40)',
  heading: '#0A0A0A',
  text: '#1C1A17',
  muted: '#5F5A52',
  dim: '#8E887E',
};

const TOP_BAR_HEIGHT = 56;

// Everything the tenant console does, grouped the way the app is organised.
const FEATURE_GROUPS = [
  {
    title: 'Property & Occupancy',
    items: [
      { icon: 'speedometer-outline', name: 'Live Dashboard', desc: 'Pending rent, monthly collection and bed occupancy at a glance.' },
      { icon: 'business-outline', name: 'Buildings & Blocks', desc: 'Every property with floors, rooms, amenities and occupancy.' },
      { icon: 'bed-outline', name: 'Bed Map', desc: 'Room-by-room view of vacant, occupied and reserved beds.' },
    ],
  },
  {
    title: 'Residents',
    items: [
      { icon: 'people-outline', name: 'Resident Profiles', desc: 'Contact, KYC, emergency contact, occupation and bed history.' },
      { icon: 'person-add-outline', name: 'Smart Onboarding', desc: 'Assign a vacant bed, capture ID proofs and record deposits.' },
      { icon: 'key-outline', name: 'Resident Login OTPs', desc: 'Approve resident app sign-ins with secure one-time codes.' },
    ],
  },
  {
    title: 'Rent & Money',
    items: [
      { icon: 'card-outline', name: 'Rent Billing', desc: 'Generate monthly rent and track dues, overdue and paid.' },
      { icon: 'receipt-outline', name: 'Payment Proofs', desc: 'Verify UPI screenshots and confirm or reject in one tap.' },
      { icon: 'cash-outline', name: 'Cash Collection', desc: 'Record cash payments against a charge with receipts.' },
      { icon: 'pricetags-outline', name: 'Discounts & Waivers', desc: 'Flat or percentage rules for residents and buildings.' },
      { icon: 'stats-chart-outline', name: 'Finance & P&L', desc: 'Income, expenses, profit and pending rent in one place.' },
    ],
  },
  {
    title: 'Daily Operations',
    items: [
      { icon: 'id-card-outline', name: 'Visitor Gate Pass', desc: 'OTP-verified visitor entry with check-in and check-out.' },
      { icon: 'chatbubbles-outline', name: 'Complaints', desc: 'Tickets with priority, status and assigned staff.' },
      { icon: 'construct-outline', name: 'Maintenance', desc: 'Scheduled repairs and upkeep for every building.' },
      { icon: 'restaurant-outline', name: 'Food Menu', desc: 'Weekly breakfast, lunch, snacks and dinner per building.' },
      { icon: 'cube-outline', name: 'Inventory & Assets', desc: 'Track furniture and appliances by status and condition.' },
    ],
  },
  {
    title: 'Team & Business',
    items: [
      { icon: 'briefcase-outline', name: 'Staff & Wardens', desc: 'Staff directory with departments and building assignment.' },
      { icon: 'shield-checkmark-outline', name: 'Roles & Permissions', desc: 'Decide exactly what each role can see and do.' },
      { icon: 'megaphone-outline', name: 'Promotions', desc: 'Partner offers your residents can view and share.' },
      { icon: 'document-text-outline', name: 'KYC & Documents', desc: 'Agreements and ID proofs stored securely in the cloud.' },
      { icon: 'notifications-outline', name: 'Notifications', desc: 'Payment, complaint and visitor alerts as they happen.' },
      { icon: 'diamond-outline', name: 'Subscription & Payments', desc: 'Your plan, billable beds and UPI or bank details.' },
    ],
  },
];

const STEPS = [
  { icon: 'business-outline', title: 'Set up your property', desc: 'Buildings, floors, rooms and beds with rent per bed.' },
  { icon: 'person-add-outline', title: 'Onboard residents', desc: 'Assign vacant beds and capture KYC in minutes.' },
  { icon: 'wallet-outline', title: 'Collect & grow', desc: 'Generate rent, verify payments and watch occupancy.' },
];

const PROMISES = [
  { icon: 'lock-closed-outline', title: 'Secure by design', desc: 'Encrypted sessions and role-based access for every user.' },
  { icon: 'flash-outline', title: 'Always in sync', desc: 'Every number comes live from your EzeHub account.' },
  { icon: 'phone-portrait-outline', title: 'Resident companion app', desc: 'Residents pay rent, raise complaints and see menus.' },
];

function GoldDivider() {
  return (
    <View style={styles.dividerRow}>
      <View style={styles.dividerLine} />
      <View style={styles.dividerDiamond} />
      <View style={styles.dividerLine} />
    </View>
  );
}

function SectionHeading({ kicker, title }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.kicker}>{kicker}</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

// Bottom sheet with the sign-in form. Rendered inside the screen (not a Modal) so Android's
// adjustResize keeps it above the keyboard.
function LoginSheet({ visible, onClose, bottomInset }) {
  const setAuth = useAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    if (visible) setMounted(true);
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 320 : 220,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
      if (finished && visible) emailRef.current?.focus();
    });
  }, [visible, progress]);

  // Hardware back closes the sheet instead of leaving the app.
  useEffect(() => {
    if (!visible) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!loading) onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, loading, onClose]);

  if (!mounted) return null;

  const handleLogin = async () => {
    const trimmed = email.trim();
    if (!trimmed || !password) {
      Alert.alert('Sign in', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/tenant/login', { email: trimmed, password });
      setAuth(data.data);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.code === 'ECONNABORTED'
          ? 'The server is waking up. Please try again in 30 seconds.'
          : err.message?.includes('Network')
          ? 'Cannot reach the server. Check your internet connection.'
          : 'Please check your credentials.');
      Alert.alert('Sign in failed', msg);
      setLoading(false);
    }
  };

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [420, 0] });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => !loading && onClose()} accessibilityLabel="Close sign in" />
      </Animated.View>

      <KeyboardAvoidingView
        // Android uses windowSoftInputMode="adjustResize", which already lifts this sheet.
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetWrap}
        pointerEvents="box-none"
      >
        <Animated.View style={[styles.sheet, { paddingBottom: Math.max(bottomInset, 12) + 12, transform: [{ translateY }] }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetKicker}>TENANT CONSOLE</Text>
              <Text style={styles.sheetTitle}>Welcome back</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              disabled={loading}
              style={styles.closeBtn}
              accessibilityLabel="Close sign in"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={18} color={P.muted} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputWrap}>
            <Ionicons name="mail-outline" size={17} color={P.muted} />
            <TextInput
              ref={emailRef}
              style={styles.input}
              placeholder="Email address"
              placeholderTextColor={P.dim}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              editable={!loading}
            />
          </View>

          <View style={styles.inputWrap}>
            <Ionicons name="key-outline" size={17} color={P.muted} />
            <TextInput
              ref={passwordRef}
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={P.dim}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={handleLogin}
              editable={!loading}
            />
            <TouchableOpacity
              onPress={() => setShowPassword((v) => !v)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={P.muted} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.signInBtn, loading && { opacity: 0.75 }]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            {loading ? (
              <ActivityIndicator color={P.ink} />
            ) : (
              <>
                <Text style={styles.signInText}>Sign In</Text>
                <Ionicons name="arrow-forward" size={18} color={P.ink} />
              </>
            )}
          </TouchableOpacity>

          <View style={styles.secureRow}>
            <Ionicons name="lock-closed" size={11} color={P.dim} />
            <Text style={styles.secureText}>Encrypted sign-in to your EzeHub account</Text>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [sheetOpen, setSheetOpen] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;

  // Top bar fades from transparent to solid as the page scrolls.
  const barBg = scrollY.interpolate({ inputRange: [0, 80], outputRange: [0, 1], extrapolate: 'clamp' });
  const heroTranslate = scrollY.interpolate({ inputRange: [0, 300], outputRange: [0, -50], extrapolate: 'clamp' });
  const heroOpacity = scrollY.interpolate({ inputRange: [0, 280], outputRange: [1, 0.3], extrapolate: 'clamp' });

  const openSheet = () => setSheetOpen(true);
  const closeSheet = () => setSheetOpen(false);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <Animated.ScrollView
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{ paddingTop: insets.top + TOP_BAR_HEIGHT, paddingBottom: insets.bottom + 32 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
      >
        {/* HERO */}
        <Animated.View style={[styles.hero, { opacity: heroOpacity, transform: [{ translateY: heroTranslate }] }]}>
          <RevealCard isHero>
            <View style={styles.logoRing}>
              <Image source={require('../../assets/icon.png')} style={styles.logo} resizeMode="contain" />
            </View>
            <Text style={styles.brand}>
              Eze<Text style={{ color: P.goldText }}>Hub</Text>
            </Text>
            <Text style={styles.brandSub}>TENANT CONSOLE</Text>
            <GoldDivider />
            <Text style={styles.headline}>
              Run your entire PG, hostel or co-living business from one{' '}
              <Text style={{ color: P.goldText }}>beautifully simple</Text> app.
            </Text>
            <View style={styles.pillRow}>
              {['Rent', 'Residents', 'Rooms', 'Operations'].map((p) => (
                <View key={p} style={styles.pill}>
                  <Text style={styles.pillText}>{p}</Text>
                </View>
              ))}
            </View>
            <View style={styles.scrollHint}>
              <Ionicons name="chevron-down" size={14} color={P.goldText} />
              <Text style={styles.scrollHintText}>Explore everything EzeHub does</Text>
            </View>
          </RevealCard>
        </Animated.View>

        {/* FEATURES */}
        <SectionHeading kicker="FEATURES" title="Everything your property needs" />
        {FEATURE_GROUPS.map((group, gIdx) => (
          <View key={group.title} style={styles.group}>
            <RevealCard delay={80 + gIdx * 60}>
              <View style={styles.groupHeader}>
                <View style={styles.groupBar} />
                <Text style={styles.groupTitle}>{group.title}</Text>
                <Text style={styles.groupCount}>{group.items.length}</Text>
              </View>
            </RevealCard>
            <View style={styles.grid}>
              {group.items.map((f, idx) => (
                <RevealCard key={f.name} delay={120 + gIdx * 60 + idx * 45} style={styles.gridCell}>
                  <View style={styles.featureCard}>
                    <View style={styles.featureIcon}>
                      <Ionicons name={f.icon} size={18} color={P.goldText} />
                    </View>
                    <Text style={styles.featureName}>{f.name}</Text>
                    <Text style={styles.featureDesc}>{f.desc}</Text>
                  </View>
                </RevealCard>
              ))}
            </View>
          </View>
        ))}

        {/* HOW IT WORKS */}
        <SectionHeading kicker="HOW IT WORKS" title="Up and running in three steps" />
        <View style={styles.steps}>
          {STEPS.map((s, idx) => (
            <RevealCard key={s.title} delay={idx * 80}>
              <View style={styles.stepRow}>
                <View style={styles.stepRail}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{idx + 1}</Text>
                  </View>
                  {idx < STEPS.length - 1 ? <View style={styles.stepLine} /> : null}
                </View>
                <View style={styles.stepBody}>
                  <View style={styles.stepTitleRow}>
                    <Ionicons name={s.icon} size={16} color={P.goldText} />
                    <Text style={styles.stepTitle}>{s.title}</Text>
                  </View>
                  <Text style={styles.stepDesc}>{s.desc}</Text>
                </View>
              </View>
            </RevealCard>
          ))}
        </View>

        {/* PROMISES */}
        <SectionHeading kicker="WHY EZEHUB" title="Built for owners who care" />
        <View style={styles.promiseCard}>
          {PROMISES.map((p, idx) => (
            <View key={p.title} style={[styles.promiseRow, idx < PROMISES.length - 1 && styles.promiseDivider]}>
              <View style={styles.promiseIcon}>
                <Ionicons name={p.icon} size={18} color={P.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.promiseTitle}>{p.title}</Text>
                <Text style={styles.promiseDesc}>{p.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* CLOSING CTA */}
        <View style={styles.ctaCard}>
          <Text style={styles.ctaTitle}>Ready to begin?</Text>
          <Text style={styles.ctaDesc}>Sign in to manage your properties, residents and rent.</Text>
          <TouchableOpacity style={styles.ctaBtn} onPress={openSheet} activeOpacity={0.85} accessibilityRole="button">
            <Text style={styles.ctaBtnText}>Login</Text>
            <Ionicons name="arrow-forward" size={16} color={P.ink} />
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <GoldDivider />
          <Text style={styles.footerText}>EzeHub • Property management, refined</Text>
        </View>
      </Animated.ScrollView>

      {/* STICKY TOP BAR WITH LOGIN */}
      <View style={[styles.topBar, { paddingTop: insets.top, height: insets.top + TOP_BAR_HEIGHT }]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.topBarSolid, { opacity: barBg }]} />
        <View style={styles.topBarRow}>
          <View style={styles.topBrand}>
            <Image source={require('../../assets/icon.png')} style={styles.topLogo} resizeMode="contain" />
            <Text style={styles.topBrandText}>
              Eze<Text style={{ color: P.goldText }}>Hub</Text>
            </Text>
          </View>
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={openSheet}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Login"
          >
            <Ionicons name="log-in-outline" size={16} color={P.ink} />
            <Text style={styles.loginBtnText}>Login</Text>
          </TouchableOpacity>
        </View>
      </View>

      <LoginSheet visible={sheetOpen} onClose={closeSheet} bottomInset={insets.bottom} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: P.bg },

  // Sticky top bar
  topBar: { position: 'absolute', top: 0, left: 0, right: 0 },
  topBarSolid: { backgroundColor: 'rgba(255, 255, 255, 0.97)', borderBottomWidth: 1, borderBottomColor: P.goldLine },
  topBarRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  topBrand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topLogo: { width: 28, height: 28, borderRadius: 8 },
  topBrandText: { color: P.heading, fontSize: 18, fontWeight: '800', letterSpacing: -0.4 },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: P.gold,
    paddingHorizontal: 18,
    height: 38,
    borderRadius: 19,
    shadowColor: P.gold,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  loginBtnText: { color: P.ink, fontSize: 14, fontWeight: '800', letterSpacing: 0.3 },

  // Hero
  hero: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 24, paddingBottom: 20 },
  logoRing: {
    alignSelf: 'center',
    width: 96,
    height: 96,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: P.goldLine,
    backgroundColor: P.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: P.gold,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  logo: { width: 66, height: 66, borderRadius: 16 },
  brand: { color: P.heading, fontSize: 40, fontWeight: '800', letterSpacing: -1, textAlign: 'center', marginTop: 18 },
  brandSub: { color: P.goldText, fontSize: 11, fontWeight: '800', letterSpacing: 4, textAlign: 'center', marginTop: 4 },
  headline: { color: P.text, fontSize: 19, fontWeight: '600', lineHeight: 28, textAlign: 'center', marginTop: 4 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 18 },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: P.goldLine, backgroundColor: P.goldSoft },
  pillText: { color: P.goldText, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  scrollHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 22 },
  scrollHintText: { color: P.muted, fontSize: 12 },

  dividerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 16, gap: 8 },
  dividerLine: { width: 56, height: 1, backgroundColor: P.goldLine },
  dividerDiamond: { width: 6, height: 6, backgroundColor: P.gold, transform: [{ rotate: '45deg' }] },

  // Sections
  sectionHead: { paddingHorizontal: 20, marginTop: 26, marginBottom: 14 },
  kicker: { color: P.goldText, fontSize: 11, fontWeight: '800', letterSpacing: 2.5 },
  sectionTitle: { color: P.heading, fontSize: 22, fontWeight: '800', letterSpacing: -0.4, marginTop: 6 },

  group: { paddingHorizontal: 16, marginBottom: 8 },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10, marginTop: 6, paddingHorizontal: 4 },
  groupBar: { width: 3, height: 14, borderRadius: 2, backgroundColor: P.gold },
  groupTitle: { color: P.text, fontSize: 14, fontWeight: '700', flex: 1 },
  groupCount: { color: P.dim, fontSize: 12, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridCell: { width: '48.5%', marginBottom: 10 },
  featureCard: {
    flex: 1,
    minHeight: 132,
    backgroundColor: P.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: P.cardBorder,
    padding: 14,
    shadowColor: '#8A6D1F',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  featureIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: P.goldSoft,
    borderWidth: 1,
    borderColor: P.goldLine,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  featureName: { color: P.heading, fontSize: 13.5, fontWeight: '700' },
  featureDesc: { color: P.muted, fontSize: 11.5, lineHeight: 16, marginTop: 4 },

  // Steps
  steps: { paddingHorizontal: 20 },
  stepRow: { flexDirection: 'row' },
  stepRail: { alignItems: 'center', width: 36 },
  stepNumber: { width: 30, height: 30, borderRadius: 15, backgroundColor: P.gold, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { color: P.ink, fontWeight: '800', fontSize: 13 },
  stepLine: { width: 1, flex: 1, minHeight: 28, backgroundColor: P.goldLine, marginVertical: 4 },
  stepBody: { flex: 1, paddingLeft: 12, paddingBottom: 20 },
  stepTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  stepTitle: { color: P.heading, fontSize: 15, fontWeight: '700' },
  stepDesc: { color: P.muted, fontSize: 12.5, lineHeight: 18, marginTop: 3 },

  // Promises
  promiseCard: {
    marginHorizontal: 16,
    backgroundColor: P.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: P.goldLine,
    paddingHorizontal: 16,
    shadowColor: '#8A6D1F',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  promiseRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 },
  promiseDivider: { borderBottomWidth: 1, borderBottomColor: P.cardBorder },
  promiseIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: P.gold, alignItems: 'center', justifyContent: 'center' },
  promiseTitle: { color: P.heading, fontSize: 14, fontWeight: '700' },
  promiseDesc: { color: P.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },

  // Closing CTA
  ctaCard: {
    marginHorizontal: 16,
    marginTop: 28,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    backgroundColor: P.goldSoft,
    borderWidth: 1,
    borderColor: P.goldLine,
  },
  ctaTitle: { color: P.heading, fontSize: 20, fontWeight: '800' },
  ctaDesc: { color: P.muted, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: P.gold,
    paddingHorizontal: 26,
    height: 46,
    borderRadius: 23,
    marginTop: 16,
  },
  ctaBtnText: { color: P.ink, fontSize: 15, fontWeight: '800' },

  footer: { alignItems: 'center', marginTop: 18 },
  footerText: { color: P.dim, fontSize: 11, letterSpacing: 0.5 },

  // Login sheet
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10, 10, 10, 0.45)' },
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  sheet: {
    backgroundColor: P.panel,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: P.goldLine,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: P.goldLine, marginBottom: 14 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  sheetKicker: { color: P.goldText, fontSize: 10, fontWeight: '800', letterSpacing: 2.5 },
  sheetTitle: { color: P.heading, fontSize: 22, fontWeight: '800', letterSpacing: -0.4, marginTop: 4 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: P.surface2,
    borderWidth: 1,
    borderColor: P.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: P.input,
    borderWidth: 1,
    borderColor: P.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 12,
  },
  input: { flex: 1, color: P.heading, fontSize: 15, paddingVertical: 0 },
  signInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 54,
    borderRadius: 16,
    backgroundColor: P.gold,
    marginTop: 4,
  },
  signInText: { color: P.ink, fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  secureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14 },
  secureText: { color: P.dim, fontSize: 11 },
});
