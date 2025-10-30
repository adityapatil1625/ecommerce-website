import { useNavigate } from 'react-router-dom';
import EditProductForm from '@components/products/EditProductForm'; // Adjust path if needed

const EditProduct = () => {
  const navigate = useNavigate();

  // Callback for successful product creation
  const handleSuccess = () => {
    // ✅ FIXED: Navigate back to the main product management page
    navigate('/manage/business-products');
  };

  return (
    <div className="py-8 px-4"> {/* Add padding around the form */}
      <EditProductForm onSuccess={handleSuccess} />
    </div>
  );
};

export default EditProduct;