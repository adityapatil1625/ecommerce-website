import { useNavigate } from 'react-router-dom';
import ProductForm from '@components/common/ProductForm'; // Adjust path if needed

const EditProduct = () => {
  const navigate = useNavigate();

  // Callback for successful product update
  const handleSuccess = () => {
    // Navigate back to the main product management page
    navigate('/manage-business/products');
  };

  return (
    <ProductForm mode="edit" onSuccess={handleSuccess} />
  );
};

export default EditProduct;