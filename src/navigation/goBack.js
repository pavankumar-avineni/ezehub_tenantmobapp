// Go to the previous screen. When there is no history (for example a tab root,
// or a screen opened directly), fall back to the Home tab instead of doing nothing.
export function goBackSafe(navigation) {
  if (navigation.canGoBack()) {
    navigation.goBack();
  } else {
    navigation.navigate('MainTabs', { screen: 'Dashboard' });
  }
}

// Tab roots have no history of their own, so their back button always returns Home.
export function goHome(navigation) {
  navigation.navigate('MainTabs', { screen: 'Dashboard' });
}
