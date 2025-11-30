/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Stethoscope, CheckCircle, Plus, Syringe, Trash2 } from "lucide-react";
import petIcon from "@/assets/pet-icon.png";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface Pet {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  age: number | null;
  image_url: string | null;
}

interface Appointment {
  id: string;
  pet_id: string;
  appointment_date: string;
  appointment_type: string;
  status: string;
  reason: string;
  notes: string | null;
  pets: Pet | null;
  profiles: { first_name: string; last_name: string; email: string } | null;
}

interface VaccinationReminder {
  id: string;
  pet_id: string;
  user_id: string;
  vaccine_name: string;
  due_date: string;
  status: string;
  pets: Pet | null;
  profiles: { first_name: string; last_name: string; email: string } | null;
}

const VetPortal = () => {
  const { toast } = useToast();
  const { user, userRole, signOut } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [vaccinationReminders, setVaccinationReminders] = useState<VaccinationReminder[]>([]);
  const [adoptedPets, setAdoptedPets] = useState<any[]>([]);
  const [isReminderDialogOpen, setIsReminderDialogOpen] = useState(false);
  const [reminderFormData, setReminderFormData] = useState({
    pet_id: '',
    vaccine_name: '',
    due_date: ''
  });

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (userRole !== "vet") {
      toast({
        title: "Access Denied",
        description: "You dont have veterinarian privileges.",
        variant: "destructive"
      });
      navigate("/");
      return;
    }
    fetchAppointments();
    fetchVaccinationReminders();
    fetchAdoptedPets();
  }, [user, userRole, navigate]);

  const fetchAppointments = async () => {
    try {
      // Fetch appointments without joins
      const { data: appointmentsData, error: appointmentsError } = await supabase
        .from("vet_appointments")
        .select("*")
        .order("appointment_date", { ascending: false });
      
      if (appointmentsError) throw appointmentsError;

      // Fetch related data separately
      const appointmentsWithDetails = await Promise.all(
        (appointmentsData || []).map(async (apt) => {
          // Fetch pet details
          const { data: petData } = await supabase
            .from("pets")
            .select("id, name, species, breed, age, image_url")
            .eq("id", apt.pet_id)
            .single();

          // Fetch user profile details
          const { data: profileData } = await supabase
            .from("profiles")
            .select("first_name, last_name, email")
            .eq("id", apt.user_id)
            .single();

          return {
            ...apt,
            pets: petData,
            profiles: profileData
          };
        })
      );

      setAppointments(appointmentsWithDetails as unknown as Appointment[]);
    } catch (error) {
      console.error("Error fetching appointments:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAppointmentStatusUpdate = async (appointmentId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("vet_appointments")
        .update({ status: newStatus })
        .eq("id", appointmentId);

      if (error) throw error;

      toast({ title: "Success", description: `Appointment marked as ${newStatus}` });
      fetchAppointments();
    } catch (error) {
      console.error("Error updating appointment:", error);
      toast({ title: "Error", description: "Failed to update appointment", variant: "destructive" });
    }
  };

  const fetchVaccinationReminders = async () => {
    try {
      const { data: remindersData, error } = await supabase
        .from("vaccination_reminders")
        .select("*")
        .order("due_date", { ascending: true });

      if (error) throw error;

      const remindersWithDetails = await Promise.all(
        (remindersData || []).map(async (reminder) => {
          const { data: petData } = await supabase
            .from("pets")
            .select("id, name, species, breed, age, image_url")
            .eq("id", reminder.pet_id)
            .single();

          const { data: profileData } = await supabase
            .from("profiles")
            .select("first_name, last_name, email")
            .eq("id", reminder.user_id)
            .single();

          return {
            ...reminder,
            pets: petData,
            profiles: profileData
          };
        })
      );

      setVaccinationReminders(remindersWithDetails as VaccinationReminder[]);
    } catch (error) {
      console.error("Error fetching vaccination reminders:", error);
    }
  };

  const fetchAdoptedPets = async () => {
    try {
      // Get pets with approved adoption applications
      const { data: applications, error } = await supabase
        .from("adoption_applications")
        .select("*")
        .eq("status", "approved");

      if (error) throw error;

      // Fetch related pet and profile data separately
      const adoptedPetsWithDetails = await Promise.all(
        (applications || []).map(async (app) => {
          const { data: petData } = await supabase
            .from("pets")
            .select("id, name, species, breed")
            .eq("id", app.pet_id)
            .single();

          const { data: profileData } = await supabase
            .from("profiles")
            .select("id, first_name, last_name, email")
            .eq("id", app.user_id)
            .single();

          return {
            ...app,
            pets: petData,
            profiles: profileData
          };
        })
      );

      setAdoptedPets(adoptedPetsWithDetails);
    } catch (error) {
      console.error("Error fetching adopted pets:", error);
    }
  };

  const handleCreateReminder = async () => {
    try {
      if (!reminderFormData.pet_id || !reminderFormData.vaccine_name || !reminderFormData.due_date) {
        toast({ title: "Validation Error", description: "All fields are required", variant: "destructive" });
        return;
      }

      // Find the user_id for the selected pet
      const selectedPet = adoptedPets.find(app => app.pet_id === reminderFormData.pet_id);
      if (!selectedPet) {
        toast({ title: "Error", description: "Pet owner not found", variant: "destructive" });
        return;
      }

      console.log('Selected pet:', selectedPet);
      console.log('Creating reminder with user_id:', selectedPet.user_id);

      const { data, error } = await supabase
        .from("vaccination_reminders")
        .insert({
          pet_id: reminderFormData.pet_id,
          user_id: selectedPet.user_id,
          vaccine_name: reminderFormData.vaccine_name,
          due_date: reminderFormData.due_date,
          status: 'pending'
        })
        .select();

      if (error) {
        console.error('Insert error:', error);
        console.error('Error details:', JSON.stringify(error, null, 2));
        throw error;
      }

      console.log('Reminder created:', data);

      toast({ title: "Success", description: "Vaccination reminder created" });
      setIsReminderDialogOpen(false);
      setReminderFormData({ pet_id: '', vaccine_name: '', due_date: '' });
      fetchVaccinationReminders();
    } catch (error: any) {
      console.error("Error creating reminder:", error);
      const errorMessage = error.message || error.hint || "Failed to create reminder";
      toast({ 
        title: "Error", 
        description: errorMessage,
        variant: "destructive" 
      });
    }
  };

  const handleMarkVaccinationReceived = async (reminderId: string) => {
    try {
      const { error } = await supabase
        .from("vaccination_reminders")
        .delete()
        .eq("id", reminderId);

      if (error) throw error;

      toast({ title: "Success", description: "Vaccination marked as received and reminder removed" });
      fetchVaccinationReminders();
    } catch (error) {
      console.error("Error marking vaccination:", error);
      toast({ title: "Error", description: "Failed to update vaccination status", variant: "destructive" });
    }
  };

  const scheduledAppointments = appointments.filter(a => a.status === "scheduled");
  const completedAppointments = appointments.filter(a => a.status === "completed");
  const pendingReminders = vaccinationReminders.filter(r => r.status === "pending");

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border bg-card shadow-sm">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={petIcon} alt="PawHaven" className="h-10 w-10" />
            <div>
              <span className="text-xl font-bold bg-gradient-hero bg-clip-text text-transparent">
                PawHaven Vet Portal
              </span>
              <p className="text-xs text-muted-foreground">Veterinarian Dashboard</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/">View Site</Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={signOut}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container py-8">
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                Scheduled Appointments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{scheduledAppointments.length}</div>
              <p className="text-xs text-muted-foreground">Pending appointments</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-accent" />
                Completed Appointments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{completedAppointments.length}</div>
              <p className="text-xs text-muted-foreground">Total completed</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Syringe className="h-4 w-4 text-warning" />
                Pending Vaccinations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingReminders.length}</div>
              <p className="text-xs text-muted-foreground">Due reminders</p>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Appointments
            </CardTitle>
            <CardDescription>Manage scheduled and completed appointments</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground">Loading appointments...</p>
            ) : appointments.length === 0 ? (
              <p className="text-muted-foreground">No appointments found</p>
            ) : (
              <div className="space-y-4">
                {appointments.map((apt) => (
                  <div key={apt.id} className="flex items-start justify-between p-4 rounded-lg border border-border">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{apt.pets?.name || "Unknown Pet"}</p>
                        <Badge variant={apt.status === "completed" ? "default" : apt.status === "scheduled" ? "secondary" : "outline"}>
                          {apt.status}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          {apt.appointment_type}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Owner: {apt.profiles?.first_name} {apt.profiles?.last_name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Date: {new Date(apt.appointment_date).toLocaleString()}
                      </p>
                      <p className="text-sm">Reason: {apt.reason}</p>
                      {apt.notes && (
                        <p className="text-xs text-muted-foreground">Notes: {apt.notes}</p>
                      )}
                    </div>
                    {apt.status === "scheduled" && (
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="default"
                          onClick={() => handleAppointmentStatusUpdate(apt.id, "completed")}
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Complete
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-card mt-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Syringe className="h-5 w-5" />
                  Vaccination Reminders
                </CardTitle>
                <CardDescription>Create and manage vaccination reminders for adopted pets</CardDescription>
              </div>
              <Dialog open={isReminderDialogOpen} onOpenChange={setIsReminderDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-2">
                    <Plus className="h-4 w-4" />
                    New Reminder
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Vaccination Reminder</DialogTitle>
                    <DialogDescription>
                      Set a vaccination reminder for an adopted pet
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="pet">Select Pet</Label>
                      <Select value={reminderFormData.pet_id} onValueChange={(value) => setReminderFormData({...reminderFormData, pet_id: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a pet" />
                        </SelectTrigger>
                        <SelectContent>
                          {adoptedPets.map((app) => (
                            <SelectItem key={app.pet_id} value={app.pet_id}>
                              {app.pets?.name} ({app.profiles?.first_name} {app.profiles?.last_name})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="vaccine_name">Vaccine Name</Label>
                      <Input
                        id="vaccine_name"
                        value={reminderFormData.vaccine_name}
                        onChange={(e) => setReminderFormData({...reminderFormData, vaccine_name: e.target.value})}
                        placeholder="e.g., Rabies, DHPP, Bordetella"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="due_date">Due Date</Label>
                      <Input
                        id="due_date"
                        type="date"
                        value={reminderFormData.due_date}
                        onChange={(e) => setReminderFormData({...reminderFormData, due_date: e.target.value})}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setIsReminderDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleCreateReminder}>
                        Create Reminder
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {vaccinationReminders.length === 0 ? (
              <p className="text-muted-foreground">No vaccination reminders</p>
            ) : (
              <div className="space-y-4">
                {vaccinationReminders.map((reminder) => (
                  <div key={reminder.id} className="flex items-start justify-between p-4 rounded-lg border border-border">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{reminder.pets?.name || "Unknown Pet"}</p>
                        <Badge variant={reminder.status === "pending" ? "secondary" : "default"}>
                          {reminder.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Owner: {reminder.profiles?.first_name} {reminder.profiles?.last_name}
                      </p>
                      <p className="text-sm">
                        Vaccine: <span className="font-medium">{reminder.vaccine_name}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Due: {new Date(reminder.due_date).toLocaleDateString()}
                      </p>
                    </div>
                    {reminder.status === "pending" && (
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="default"
                          onClick={() => handleMarkVaccinationReceived(reminder.id)}
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Vaccination Received
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default VetPortal;
