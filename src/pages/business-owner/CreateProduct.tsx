import { useNavigate } from 'react-router-dom';
import CreateProductForm from '@components/products/CreateProductForm'; // Adjust path if needed

const CreateProduct = () => {
  const navigate = useNavigate();

  // Callback for successful product creation
  const handleSuccess = () => {
    // Navigate back to the product management page after success
    navigate('/manage/business-products'); // Adjust this route if needed
  };

  return (
    <div className="py-8 px-4"> {/* Add padding around the form */}
      <CreateProductForm onSuccess={handleSuccess} />
    </div>
  );
};

export default CreateProduct;