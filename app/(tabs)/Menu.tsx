import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

// Sample images (replace with your actual image imports)
const foodImages = {
  chicken: require('@/assets/images/pasta.jpg'),
  curry: require('@/assets/images/pasta.jpg'),
  seafood: require('@/assets/images/pasta.jpg'),
  beef: require('@/assets/images/pasta.jpg'),
  juice: require('@/assets/images/pasta.jpg'),
  coffee: require('@/assets/images/pasta.jpg'),
  pizza: require('@/assets/images/pasta.jpg'),
  pasta: require('@/assets/images/pasta.jpg'),
  icecream: require('@/assets/images/pasta.jpg'),
  cake: require('@/assets/images/pasta.jpg'),
};

const menuItems = [
  {
    id: '1',
    category: 'Popular',
    items: [
      {
        id: '101',
        name: 'Grilled Chicken with Rice',
        price: 'Ksh1,200',
        description: 'Tender grilled chicken served with a side of fluffy rice and a tangy sauce.',
        rating: 4.7,
        favorites: 150,
        photos: 12,
        delivery: 'Free Delivery',
        location: 'Nairobi CBD',
        image: foodImages.chicken
      },
      {
        id: '102',
        name: 'Vegetable Curry',
        price: 'Ksh850',
        description: 'A rich and flavorful vegetable curry with a blend of fresh vegetables and aromatic spices.',
        rating: 4.5,
        favorites: 120,
        photos: 8,
        delivery: 'Free Delivery',
        location: 'Westlands',
        image: foodImages.curry
      },
      {
        id: '103',
        name: 'Seafood Platter',
        price: 'Ksh1,500',
        description: 'A delightful platter of fresh seafood including prawns, calamari, and fish, grilled to perfection.',
        rating: 4.8,
        favorites: 200,
        photos: 24,
        delivery: 'Free Delivery',
        location: 'Karen',
        image: foodImages.seafood
      },
      {
        id: '104',
        name: 'Beef Stir-Fry',
        price: 'Ksh950',
        description: 'Savory beef stir-fry with a mix of colorful vegetables and a light, flavorful sauce.',
        rating: 4.6,
        favorites: 180,
        photos: 15,
        delivery: 'Free Delivery',
        location: 'Kilimani',
        image: foodImages.beef
      }
    ]
  },
  {
    id: '2',
    category: 'Drinks',
    items: [
      {
        id: '201',
        name: 'Fresh Juice',
        price: 'Ksh350',
        description: 'Freshly squeezed juice made from seasonal fruits.',
        rating: 4.4,
        favorites: 90,
        photos: 10,
        delivery: 'Free Delivery',
        location: 'Nairobi CBD',
        image: foodImages.juice
      },
      {
        id: '202',
        name: 'Premium Coffee',
        price: 'Ksh450',
        description: 'Rich arabica coffee brewed to perfection with optional milk and sugar.',
        rating: 4.6,
        favorites: 110,
        photos: 8,
        delivery: 'Free Delivery',
        location: 'Westlands',
        image: foodImages.coffee
      }
    ]
  },
  {
    id: '3',
    category: 'Food',
    items: [
      {
        id: '301',
        name: 'Margherita Pizza',
        price: 'Ksh1,100',
        description: 'Classic pizza with tomato sauce, mozzarella cheese, and fresh basil.',
        rating: 4.7,
        favorites: 170,
        photos: 15,
        delivery: 'Free Delivery',
        location: 'Nairobi CBD',
        image: foodImages.pizza
      },
      {
        id: '302',
        name: 'Creamy Pasta',
        price: 'Ksh950',
        description: 'Pasta in a rich creamy sauce with mushrooms and herbs.',
        rating: 4.5,
        favorites: 130,
        photos: 10,
        delivery: 'Free Delivery',
        location: 'Kilimani',
        image: foodImages.pasta
      }
    ]
  },
  {
    id: '4',
    category: 'Desserts',
    items: [
      {
        id: '401',
        name: 'Vanilla Ice Cream',
        price: 'Ksh400',
        description: 'Homemade vanilla ice cream with real vanilla beans.',
        rating: 4.8,
        favorites: 140,
        photos: 12,
        delivery: 'Free Delivery',
        location: 'Karen',
        image: foodImages.icecream
      },
      {
        id: '402',
        name: 'Chocolate Cake',
        price: 'Ksh600',
        description: 'Rich chocolate cake with layers of chocolate ganache.',
        rating: 4.9,
        favorites: 190,
        photos: 18,
        delivery: 'Free Delivery',
        location: 'Westlands',
        image: foodImages.cake
      }
    ]
  }
];

const MenuScreen = () => {
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeCategory, setActiveCategory] = useState('Popular');

  const openItemDetails = (item) => {
    setSelectedItem(item);
    setModalVisible(true);
  };

  const filteredItems = menuItems.find(cat => cat.category === activeCategory)?.items || [];

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.header}>SmartDine</Text>
        
        {/* Category Tabs */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryContainer}
        >
          {menuItems.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryTab,
                activeCategory === category.category && styles.activeCategoryTab
              ]}
              onPress={() => setActiveCategory(category.category)}
            >
              <Text style={[
                styles.categoryText,
                activeCategory === category.category && styles.activeCategoryText
              ]}>
                {category.category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Menu Items */}
        <View style={styles.itemsContainer}>
          {filteredItems.map((item) => (
            <TouchableOpacity 
              key={item.id} 
              style={styles.itemCard}
              onPress={() => openItemDetails(item)}
            >
              <Image source={item.image} style={styles.itemImage} />
              <View style={styles.itemContent}>
                <Text style={styles.itemPrice}>{item.price}</Text>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemDescription}>{item.description}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Item Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
            
            {selectedItem && (
              <>
                <Image source={selectedItem.image} style={styles.modalImage} />
                <Text style={styles.modalTitle}>{selectedItem.name}</Text>
                <Text style={styles.modalPrice}>{selectedItem.price}</Text>
                <Text style={styles.modalLocation}>{selectedItem.location}</Text>
                
                <View style={styles.deliveryRow}>
                  <Ionicons name="car" size={16} color="#4CAF50" />
                  <Text style={styles.deliveryText}>{selectedItem.delivery}</Text>
                </View>
                
                <View style={styles.ratingRow}>
                  <View style={styles.ratingContainer}>
                    <Ionicons name="star" size={16} color="#FFD700" />
                    <Text style={styles.ratingText}>{selectedItem.rating}</Text>
                  </View>
                  <Text style={styles.favoritesText}>{selectedItem.favorites} Favorites</Text>
                  <Text style={styles.photosText}>{selectedItem.photos} Photos</Text>
                </View>
                
                <View style={styles.tabs}>
                  <Text style={styles.activeTab}>DETAILS</Text>
                  <Text style={styles.inactiveTab}>REVIEWS</Text>
                </View>
                
                <Text style={styles.modalDescription}>{selectedItem.description}</Text>
                
                <TouchableOpacity style={styles.addButton}>
                  <Text style={styles.addButtonText}>Add to Order</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  scrollContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  categoryContainer: {
    paddingBottom: 12,
    marginBottom: 16,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
  },
  activeCategoryTab: {
    backgroundColor: '#FF6B6B',
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeCategoryText: {
    color: '#FFF',
  },
  itemsContainer: {
    marginTop: 8,
  },
  itemCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  itemImage: {
    width: 100,
    height: 100,
    resizeMode: 'cover',
  },
  itemContent: {
    flex: 1,
    padding: 12,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6B6B',
    marginBottom: 4,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 40,
    maxHeight: Dimensions.get('window').height * 0.85,
  },
  modalImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 1,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: 20,
    padding: 4,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
    paddingHorizontal: 24,
    marginTop: 16,
  },
  modalPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6B6B',
    marginBottom: 8,
    paddingHorizontal: 24,
  },
  modalLocation: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    paddingHorizontal: 24,
  },
  deliveryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 24,
  },
  deliveryText: {
    fontSize: 14,
    color: '#4CAF50',
    marginLeft: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 24,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  ratingText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 4,
  },
  favoritesText: {
    fontSize: 14,
    color: '#666',
    marginRight: 16,
  },
  photosText: {
    fontSize: 14,
    color: '#666',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
    marginBottom: 16,
    paddingHorizontal: 24,
  },
  activeTab: {
    paddingBottom: 8,
    marginRight: 16,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    borderBottomWidth: 2,
    borderBottomColor: '#FF6B6B',
  },
  inactiveTab: {
    paddingBottom: 8,
    fontSize: 16,
    color: '#666',
  },
  modalDescription: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 24,
  },
  addButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 24,
    marginTop: 8,
  },
  addButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default MenuScreen;