import { useNavigate } from 'react-router-dom';
import EditProductForm from '@components/products/EditProductForm'; // Adjust path if needed

const EditProduct = () => {
  const navigate = useNavigate();

  // Callback for successful product update
  const handleSuccess = () => {
    // Navigate back to the main product management page
    navigate('/manage-business/products');
  };

  return (
    <EditProductForm onSuccess={handleSuccess} />
  );
};

export default EditProduct;