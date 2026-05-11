import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import AuthStack from './AuthStack';
import PatientStack from './PatientStack';
import ProviderStack from './ProviderStack';
import { colors } from '../theme/colors';

export default function AppNavigator() {
  const { user, role, initialized } = useSelector(state => state.auth);

  // Show spinner while Firebase resolves the persisted session
  if (!initialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!user
        ? <AuthStack />
        : role === 'provider'
          ? <ProviderStack />
          : <PatientStack />
      }
    </NavigationContainer>
  );
}
