import { useQuery } from '@tanstack/react-query';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { productApi } from '@/features/products/product.api';
import { categoryApi } from '@/features/categories/category.api';
import { queryKeys } from '@/api/queryKeys';
import { Badge, Button, Card, Muted, ProductImage, Screen, Title } from '@/components/ui';
import { formatBDT } from '@/utils/formatters';
import { useCart } from '@/context/CartContext';
import { colors } from '@/theme/colors';

export const HomeScreen = ({ navigation }) => {
  const { addItem, itemCount } = useCart();
  const { data: products = [] } = useQuery({
    queryKey: queryKeys.products.list({ onlyActive: true }),
    queryFn: () => productApi.getAll({ onlyActive: true }),
  });
  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: () => categoryApi.getAll(),
  });

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <View style={styles.topRow}>
              <Title>Pochondo</Title>
              <Button
                title={`Cart (${itemCount})`}
                variant="outline"
                style={{ height: 36, paddingHorizontal: 10 }}
                onPress={() => navigation.navigate('Cart')}
              />
            </View>
            <Muted style={{ marginTop: 4 }}>Shop Smart · Live Better — RN mirror of web storefront</Muted>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={categories.slice(0, 10)}
              keyExtractor={(c) => c.id}
              style={{ marginTop: 12 }}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => navigation.navigate('Catalog', { categoryId: item.id })}
                  style={styles.chip}
                >
                  <Text style={styles.chipText}>{item.name}</Text>
                </Pressable>
              )}
            />
            <Text style={styles.section}>Featured products</Text>
          </View>
        }
        data={products.slice(0, 30)}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 10 }}>
            <Pressable
              style={styles.row}
              onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
            >
              <ProductImage uri={item.images?.[0]} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.name} numberOfLines={2}>
                  {item.name}
                </Text>
                <Muted>{item.vendorName}</Muted>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>{formatBDT(item.effectivePrice)}</Text>
                  {item.discountPercentage > 0 ? (
                    <Badge label={`-${item.discountPercentage}%`} tone="danger" />
                  ) : null}
                </View>
              </View>
            </Pressable>
            <Button
              title="Add to cart"
              style={{ marginTop: 10, height: 40 }}
              onPress={() => {
                addItem(item, 1);
              }}
            />
          </Card>
        )}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chip: {
    backgroundColor: '#eef2ff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 8,
  },
  chipText: { color: colors.primary, fontWeight: '600', fontSize: 12 },
  section: { marginTop: 16, fontSize: 16, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row' },
  name: { fontWeight: '700', color: colors.text, fontSize: 14 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  price: { fontWeight: '800', color: colors.text, fontSize: 15 },
});
