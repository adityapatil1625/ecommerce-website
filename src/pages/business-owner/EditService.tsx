// Filename: EditService.tsx
import EditServiceForm from '@/components/service/EditServiceForm';
import { useNavigate } from 'react-router-dom';

const EditService = () => {
  const navigate = useNavigate();

  // Callback for successful service update
  const handleSuccess = () => {
    // Navigate back to the main service management page
    navigate('/manage-business/services');
  };

  return (
    <div className="py-8 px-4"> {/* Add padding around the form */}
      <EditServiceForm onSuccess={handleSuccess} />
    </div>
  );
};

export default EditService;