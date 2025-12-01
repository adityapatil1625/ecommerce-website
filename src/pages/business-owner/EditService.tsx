// Filename: EditService.tsx
import ServiceForm from '@components/service/ServiceForm';
import { useNavigate } from 'react-router-dom';

const EditService = () => {
  const navigate = useNavigate();

  // Callback for successful service update
  const handleSuccess = () => {
    // Navigate back to the main service management page
    navigate('/manage-business/services');
  };

  return (
    <ServiceForm mode="edit" onSuccess={handleSuccess} />
  );
};

export default EditService;