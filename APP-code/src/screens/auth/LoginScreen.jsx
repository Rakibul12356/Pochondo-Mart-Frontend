import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { Button, Card, Input, Muted, Screen, Title } from '@/components/ui';
import { DEMO_PASSWORD } from '@/mocks/seedData';
import { colors } from '@/theme/colors';

const DEMOS = [
  { email: 'customer@marketplace.com', label: 'Customer' },
  { email: 'vendor@marketplace.com', label: 'Vendor' },
  { email: 'admin@marketplace.com', label: 'Admin' },
  { email: 'superadmin@marketplace.com', label: 'Super Admin' },
];

export const LoginScreen = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('customer@marketplace.com');
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setLoading(true);
    try {
      await login({ email, password });
      // RootNavigator remounts by auth key into the role home tabs.
    } catch (err) {
      Alert.alert('Login failed', err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <Title>Pochondo</Title>
        <Muted style={{ marginTop: 6, marginBottom: 18 }}>
          Same mock marketplace as the web app — React Native port.
        </Muted>

        <Card>
          <Text style={styles.label}>Email</Text>
          <Input
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Text style={[styles.label, { marginTop: 12 }]}>Password</Text>
          <Input secureTextEntry value={password} onChangeText={setPassword} />
          <Button
            title="Sign in"
            onPress={onSubmit}
            loading={loading}
            style={{ marginTop: 16 }}
          />
        </Card>

        <Muted style={{ marginTop: 16, marginBottom: 8 }}>Quick demo accounts ({DEMO_PASSWORD})</Muted>
        <View style={styles.demoRow}>
          {DEMOS.map((d) => (
            <Button
              key={d.email}
              title={d.label}
              variant="outline"
              style={styles.demoBtn}
              onPress={() => {
                setEmail(d.email);
                setPassword(DEMO_PASSWORD);
              }}
            />
          ))}
        </View>

        <Button
          title="Create customer account"
          variant="outline"
          style={{ marginTop: 16 }}
          onPress={() => navigation.navigate('RegisterCustomer')}
        />
        <Button
          title="Apply as vendor"
          variant="outline"
          style={{ marginTop: 10 }}
          onPress={() => navigation.navigate('RegisterVendor')}
        />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 48 },
  label: { fontSize: 12, fontWeight: '600', color: colors.text, marginBottom: 6 },
  demoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  demoBtn: { minWidth: '46%', height: 40 },
});
