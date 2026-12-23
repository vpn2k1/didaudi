import { useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { PlaceSummary, searchPlaces } from '../src/lib/api';

export default function Home() {
  const [items, setItems] = useState<PlaceSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    searchPlaces('').then(setItems, (e: Error) => setError(e.message));
  }, []);

  if (error) return <Text style={{ padding: 16 }}>Lỗi: {error}</Text>;
  return (
    <FlatList
      data={items}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => (
        <View style={{ padding: 16 }}>
          <Text style={{ fontWeight: '600' }}>{item.name}</Text>
          <Text>{item.area ?? item.address}</Text>
        </View>
      )}
    />
  );
}
