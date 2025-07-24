import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface FavouriteItem {
  id: string;
  type: 'dish' | 'restaurant';
  name: string;
  image: any;
  description: string;
  price?: string;
}

const initialFavouriteItems: FavouriteItem[] = [
  {
    id: '1',
    type: 'dish',
    name: 'BBQ Wings',
    image: require('@/assets/images/chicken.jpg'),
    description: 'Spicy and crispy grilled wings',
    price: 'KES 850',
  },
  {
    id: '2',
    type: 'restaurant',
    name: 'OceanView Lounge',
    image: require('@/assets/images/restaurant.jpeg'),
    description: 'Seafood specialist with rooftop dining',
  },
  {
    id: '3',
    type: 'dish',
    name: 'Chocolate Lava Cake',
    image: require('@/assets/images/deserts.jpg'),
    description: 'Hot fudge cake with molten chocolate inside',
    price: 'KES 450',
  },
  {
    id: '4',
    type: 'dish',
    name: 'Grilled Meat',
    image: require('@/assets/images/nyama-choma.jpeg'),
    description: 'Tender grilled meat with special spices',
    price: 'KES 1,299',
  },
  {
    id: '5',
    type: 'restaurant',
    name: 'Pilau Place',
    image: require('@/assets/images/pilau.jpeg'),
    description: 'Best pilau in town with coastal flavors',
  },
];

const FavouritesScreen: React.FC = () => {
  const [favouriteItems, setFavouriteItems] = useState<FavouriteItem[]>(initialFavouriteItems);
  const router = useRouter();

  const dishes = favouriteItems.filter(item => item.type === 'dish');
  const restaurants = favouriteItems.filter(item => item.type === 'restaurant');

  const handleRemoveItem = (id: string) => {
    setFavouriteItems(favouriteItems.filter(item => item.id !== id));
  };

  const renderItem = ({ item }: { item: FavouriteItem }) => (
    <View style={styles.card}>
      <Image source={item.image} style={styles.cardImage} />
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <TouchableOpacity onPress={() => handleRemoveItem(item.id)}>
            <Ionicons name="heart" size={24} color="#FF6B6B" />
          </TouchableOpacity>
        </View>
        <Text style={styles.cardDescription}>{item.description}</Text>
        {item.price && (
          <Text style={styles.cardPrice}>{item.price}</Text>
        )}
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => item.type === 'dish' ? router.push('/menu') : router.push('/restaurants')}
        >
          <Text style={styles.actionButtonText}>
            {item.type === 'dish' ? 'Order Again' : 'View Restaurant'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >

        {/* Favorite Dishes Section */}
        <Text style={styles.sectionTitle}>Favorite Dishes</Text>
        {dishes.length > 0 ? (
          <FlatList
            data={dishes}
            renderItem={renderItem}
            scrollEnabled={false}
            contentContainerStyle={styles.listContainer}
            keyExtractor={(item) => item.id}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="fastfood" size={50} color="#DDD" />
            <Text style={styles.emptyText}>No favorite dishes yet</Text>
          </View>
        )}

        {/* Favorite Restaurants Section */}
        <Text style={styles.sectionTitle}>Favorite Restaurants</Text>
        {restaurants.length > 0 ? (
          <FlatList
            data={restaurants}
            renderItem={renderItem}
            scrollEnabled={false}
            contentContainerStyle={styles.listContainer}
            keyExtractor={(item) => item.id}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="restaurant" size={50} color="#DDD" />
            <Text style={styles.emptyText}>No favorite restaurants yet</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 90,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  subHeader: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  profileIcon: {
    width: 45,
    height: 45,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#FF6B6B',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 15,
  },
  listContainer: {
    paddingBottom: 10,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 15,
    marginBottom: 15,
    flexDirection: 'row',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  cardImage: {
    width: 120,
    height: 120,
    resizeMode: 'cover',
  },
  cardContent: {
    flex: 1,
    padding: 15,
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 10,
  },
  cardDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  cardPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6B6B',
    marginBottom: 10,
  },
  actionButton: {
    backgroundColor: '#FF6B6B',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  actionButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    backgroundColor: '#FAFAFA',
    borderRadius: 15,
    marginBottom: 20,
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
    marginTop: 10,
  },
});

export default FavouritesScreen;