import CreateServiceForm from "@/components/service/CreateServiceForm"; // Adjust this import path if needed
import {useNavigate } from "react-router-dom";

const CreateServicePage = () => {
  const navigate = useNavigate();


  const handleSuccess = () => {
    navigate("/manage-business/services");
  };

  return (
    <CreateServiceForm onSuccess={handleSuccess} />
  );
};

export default CreateServicePage;