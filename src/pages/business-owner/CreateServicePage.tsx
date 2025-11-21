import CreateServiceForm from "@/components/service/CreateServiceForm"; // Adjust this import path if needed
import {useNavigate } from "react-router-dom";

const CreateServicePage = () => {
  const navigate = useNavigate();


  const handleSuccess = () => {
    navigate("/manage-business/services");
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6">
      <CreateServiceForm onSuccess={handleSuccess} />
    </div>
  );
};

export default CreateServicePage;