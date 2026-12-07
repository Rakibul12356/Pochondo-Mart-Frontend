import { useQuery } from '@tanstack/react-query';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { productApi } from '@/features/products/product.api';
import { queryKeys } from '@/api/queryKeys';
import { Badge, Button, Card, Muted, ProductImage, Screen, Title } from '@/components/ui';
import { formatBDT } from '@/utils/formatters';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { colors } from '@/theme/colors';

export const ProductDetailScreen = ({ route, navigation }) => {
  const { productId } = route.params;
  const { addItem } = useCart();
  const { toggle, has } = useWishlist();
  const { data: product, isLoading } = useQuery({
    queryKey: queryKeys.products.detail(productId),
    queryFn: () => productApi.getById(productId),
  });

  if (isLoading || !product) {
    return (
      <Screen>
        <View style={styles.wrap}>
          <Muted>Loading product…</Muted>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap}>
        <ProductImage uri={product.images?.[0]} style={styles.hero} />
        <Title style={{ marginTop: 12 }}>{product.name}</Title>
        <Muted style={{ marginTop: 4 }}>
          {product.vendorName} · {product.categoryName}
        </Muted>
        <View style={styles.row}>
          <Text style={styles.price}>{formatBDT(product.effectivePrice)}</Text>
          <Badge label={product.status} tone="success" />
        </View>
        <Card style={{ marginTop: 12 }}>
          <Muted>{product.description || 'No description'}</Muted>
        </Card>
        <Button
          title="Add to cart"
          style={{ marginTop: 14 }}
          onPress={() => {
            addItem(product, 1);
            Alert.alert('Added', `${product.name} added to cart`);
          }}
        />
        <Button
          title={has(product.id) ? 'Remove wishlist' : 'Add wishlist'}
          variant="outline"
          style={{ marginTop: 10 }}
          onPress={() => toggle(product.id)}
        />
        <Button
          title="Back to shop"
          variant="outline"
          style={{ marginTop: 10 }}
          onPress={() => navigation.goBack()}
        />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40 },
  hero: { width: '100%', height: 220, borderRadius: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  price: { fontSize: 22, fontWeight: '800', color: colors.text },
});
