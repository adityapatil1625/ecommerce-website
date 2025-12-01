import { useNavigate } from 'react-router-dom';
import ProductForm from '@components/common/ProductForm';

const CreateProduct = () => {
  const navigate = useNavigate();

  // Callback for successful product creation
  const handleSuccess = () => {
    // Navigate back to the product management page after success
    navigate('/manage-business/products');
  };

  return (    
    <ProductForm mode="create" onSuccess={handleSuccess} />
  );
};

export default CreateProduct;