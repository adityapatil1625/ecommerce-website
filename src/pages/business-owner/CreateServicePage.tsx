import ServiceForm from "@/components/service/ServiceForm";
import { useNavigate } from "react-router-dom";

const CreateServicePage = () => {
  const navigate = useNavigate();

  const handleSuccess = () => {
    navigate("/manage-business/services");
  };

  return (
    <ServiceForm mode="create" onSuccess={handleSuccess} />
  );
};

export default CreateServicePage;