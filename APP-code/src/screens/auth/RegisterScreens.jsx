import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { Button, Card, Input, Muted, Screen, Title } from '@/components/ui';
import { colors } from '@/theme/colors';

export const RegisterCustomerScreen = ({ navigation }) => {
  const { registerCustomer } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: 'Dhaka',
    address: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const onSubmit = async () => {
    setLoading(true);
    try {
      await registerCustomer({ ...form, confirmPassword: form.password });
    } catch (err) {
      Alert.alert('Registration failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <Title>Customer signup</Title>
        <Muted style={{ marginBottom: 14 }}>Same fields as web /register/customer</Muted>
        <Card>
          {[
            ['name', 'Full name'],
            ['email', 'Email'],
            ['phone', 'Phone'],
            ['city', 'City'],
            ['address', 'Address'],
            ['password', 'Password'],
          ].map(([key, label]) => (
            <Field
              key={key}
              label={label}
              value={form[key]}
              onChangeText={(v) => set(key, v)}
              secure={key === 'password'}
            />
          ))}
          <Button title="Create account" loading={loading} onPress={onSubmit} style={{ marginTop: 8 }} />
        </Card>
      </ScrollView>
    </Screen>
  );
};

export const RegisterVendorScreen = ({ navigation }) => {
  const { registerVendor } = useAuth();
  const [form, setForm] = useState({
    ownerName: '',
    storeName: '',
    email: '',
    phone: '',
    city: 'Dhaka',
    tradeLicense: '',
    businessAddress: '',
    description: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const onSubmit = async () => {
    setLoading(true);
    try {
      await registerVendor({ ...form, confirmPassword: form.password });
      Alert.alert('Submitted', 'Vendor application PENDING — await admin approval.');
    } catch (err) {
      Alert.alert('Registration failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <Title>Vendor application</Title>
        <Muted style={{ marginBottom: 14 }}>Same approval flow as web — status PENDING</Muted>
        <Card>
          {[
            ['ownerName', 'Owner name'],
            ['storeName', 'Store name'],
            ['email', 'Email'],
            ['phone', 'Phone'],
            ['city', 'City'],
            ['tradeLicense', 'Trade license / NID'],
            ['businessAddress', 'Business address'],
            ['description', 'Description'],
            ['password', 'Password'],
          ].map(([key, label]) => (
            <Field
              key={key}
              label={label}
              value={form[key]}
              onChangeText={(v) => set(key, v)}
              secure={key === 'password'}
            />
          ))}
          <Button title="Submit application" loading={loading} onPress={onSubmit} style={{ marginTop: 8 }} />
        </Card>
      </ScrollView>
    </Screen>
  );
};

const Field = ({ label, value, onChangeText, secure }) => (
  <>
    <Text style={styles.label}>{label}</Text>
    <Input
      value={value}
      onChangeText={onChangeText}
      secureTextEntry={secure}
      autoCapitalize={secure || label === 'Email' ? 'none' : 'sentences'}
      style={{ marginBottom: 10 }}
    />
  </>
);

const styles = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 48 },
  label: { fontSize: 12, fontWeight: '600', color: colors.text, marginBottom: 6 },
});
