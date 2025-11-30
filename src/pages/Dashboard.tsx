import { useState, useEffect } from "react";
import Navigation from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Heart, Calendar, FileText, Stethoscope, Bell, User, MessageSquare, UserCog, HeartHandshake, ArrowRight, Edit, Check, X, Clock } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const Dashboard = () => {
  const { user, userRole, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  
  // Redirect vets to VetPortal - wait for role to load
  useEffect(() => {
    console.log('Dashboard - authLoading:', authLoading, 'userRole:', userRole);
    if (!authLoading && userRole === 'vet') {
      console.log('Redirecting vet to VetPortal');
      navigate('/vet-portal');
    }
  }, [userRole, authLoading, navigate]);

  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<any>(null);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [profileEditing, setProfileEditing] = useState(false);
  const [ownedPets, setOwnedPets] = useState<any[]>([]);
  const [editingPetId, setEditingPetId] = useState<string | null>(null);
  const [editedPetName, setEditedPetName] = useState('');
  const [appointmentDialogOpen, setAppointmentDialogOpen] = useState(false);
  const [selectedPet, setSelectedPet] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Get tomorrow's date at 3 PM as default
  const getDefaultAppointmentDateTime = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(15, 0, 0, 0); // 3 PM
    
    const dateStr = tomorrow.toISOString().split('T')[0];
    const timeStr = '15:00';
    
    return { date: dateStr, time: timeStr };
  };
  
  const defaultDateTime = getDefaultAppointmentDateTime();
  const [appointmentData, setAppointmentData] = useState({
    appointment_date: defaultDateTime.date,
    appointment_time: defaultDateTime.time,
    reason: '',
    appointment_type: 'checkup'
  });

  // Real data from Supabase
  const [favorites, setFavorites] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [vaccinations, setVaccinations] = useState<any[]>([]);
  const [volunteerStatus, setVolunteerStatus] = useState<string | null>(null);
  const [profileData, setProfileData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip_code: ''
  });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchAllData();
  }, [user, navigate]);

  const fetchAllData = async () => {
    await Promise.all([
      fetchFavorites(),
      fetchApplications(),
      fetchAppointments(),
      fetchVaccinations(),
      fetchProfile(),
      fetchOwnedPets(),
      fetchVolunteerStatus()
    ]);
    setLoading(false);
  };

  const fetchFavorites = async () => {
    try {
      const { data, error } = await supabase
        .from('user_favorites')
        .select(`
          id,
          created_at,
          pets (
            id,
            name,
            breed,
            species,
            image_url
          )
        `)
        .eq('user_id', user?.id);

      if (error) throw error;
      setFavorites(data || []);
    } catch (error: any) {
      console.error('Failed to fetch favorites:', error);
    }
  };

  const fetchApplications = async () => {
    try {
      const { data, error } = await supabase
        .from('adoption_applications')
        .select(`
          id,
          status,
          submitted_at,
          pets (
            id,
            name,
            image_url
          )
        `)
        .eq('user_id', user?.id)
        .order('submitted_at', { ascending: false });

      if (error) throw error;
      setApplications(data || []);
    } catch (error: any) {
      console.error('Failed to fetch applications:', error);
    }
  };

  const fetchAppointments = async () => {
    try {
      const { data, error } = await supabase
        .from('vet_appointments')
        .select(`
          id,
          appointment_date,
          reason,
          status,
          pets (
            id,
            name
          )
        `)
        .eq('user_id', user?.id)
        .gte('appointment_date', new Date().toISOString())
        .order('appointment_date', { ascending: true });

      if (error) throw error;
      setAppointments(data || []);
    } catch (error: any) {
      console.error('Failed to fetch appointments:', error);
    }
  };

  const fetchVaccinations = async () => {
    try {
      const { data, error } = await supabase
        .from('vaccination_reminders')
        .select(`
          id,
          vaccine_name,
          due_date,
          status,
          pets (
            id,
            name
          )
        `)
        .eq('user_id', user?.id)
        .eq('status', 'pending')
        .gte('due_date', new Date().toISOString())
        .order('due_date', { ascending: true });

      if (error) throw error;
      setVaccinations(data || []);
    } catch (error: any) {
      console.error('Failed to fetch vaccinations:', error);
    }
  };

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();

      if (error) throw error;
      if (data) {
        setProfileData({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          phone: data.phone || '',
          address: data.address || '',
          city: data.city || '',
          state: data.state || '',
          zip_code: data.zip_code || ''
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch profile:', error);
    }
  };

  const fetchOwnedPets = async () => {
    try {
      // Get approved adoption applications
      const { data: approvedApps, error } = await supabase
        .from('adoption_applications')
        .select(`
          id,
          pet_id,
          approved_at:reviewed_at,
          pets (
            id,
            name,
            species,
            breed,
            age,
            gender,
            image_url,
            vaccination_status,
            spayed_neutered
          )
        `)
        .eq('user_id', user?.id)
        .eq('status', 'approved');

      if (error) throw error;
      
      // Extract pets from approved applications
      const pets = (approvedApps || [])
        .filter(app => app.pets)
        .map(app => ({
          ...app.pets,
          adopted_at: app.approved_at
        }));
      
      setOwnedPets(pets);
    } catch (error: any) {
      console.error('Failed to fetch owned pets:', error);
    }
  };

  const fetchVolunteerStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('volunteers')
        .select('status')
        .eq('user_id', user?.id)
        .maybeSingle();

      if (error) throw error;
      setVolunteerStatus(data?.status || null);
    } catch (error) {
      console.error('Error fetching volunteer status:', error);
    }
  };

  const handleUpdatePetName = async (petId: string) => {
    if (!editedPetName.trim()) {
      toast.error("Pet name cannot be empty");
      return;
    }

    try {
      const { error } = await supabase
        .from('pets')
        .update({ name: editedPetName })
        .eq('id', petId);

      if (error) throw error;

      toast.success("Pet name updated successfully!");
      setEditingPetId(null);
      setEditedPetName('');
      fetchOwnedPets();
    } catch (error: any) {
      console.error('Failed to update pet name:', error);
      toast.error("Failed to update pet name");
    }
  };

  const handleBookAppointment = async () => {
    if (!selectedPet || !appointmentData.appointment_date || !appointmentData.appointment_time || !appointmentData.reason.trim()) {
      toast.error("Please fill in all appointment details");
      return;
    }

    try {
      const appointmentDateTime = new Date(`${appointmentData.appointment_date}T${appointmentData.appointment_time}`);
      const now = new Date();

      // Validate that appointment date/time is valid
      if (isNaN(appointmentDateTime.getTime())) {
        toast.error("Invalid date/time", {
          description: "Please select a valid date and time."
        });
        return;
      }

      // Validate that appointment is not in the past
      if (appointmentDateTime <= now) {
        toast.error("Invalid appointment date", {
          description: "Please select a future date and time for your appointment."
        });
        return;
      }
      
      const { error } = await supabase
        .from('vet_appointments')
        .insert({
          pet_id: selectedPet.id,
          user_id: user?.id,
          appointment_date: appointmentDateTime.toISOString(),
          appointment_type: appointmentData.appointment_type,
          reason: appointmentData.reason,
          status: 'scheduled'
        });

      if (error) throw error;

      toast.success("Appointment booked successfully!");
      setAppointmentDialogOpen(false);
      setSelectedPet(null);
      setAppointmentData({
        appointment_date: '',
        appointment_time: '',
        reason: '',
        appointment_type: 'checkup'
      });
      fetchAppointments();
    } catch (error: any) {
      console.error('Failed to book appointment:', error);
      toast.error("Failed to book appointment");
    }
  };

  const handleUpdateProfile = async () => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          first_name: profileData.first_name,
          last_name: profileData.last_name,
          phone: profileData.phone,
          address: profileData.address,
          city: profileData.city,
          state: profileData.state,
          zip_code: profileData.zip_code
        })
        .eq('id', user?.id);

      if (error) throw error;

      toast.success("Profile updated successfully!");
      setProfileEditing(false);
    } catch (error: any) {
      console.error('Failed to update profile:', error);
      toast.error("Failed to update profile: " + error.message);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackComment.trim()) {
      toast.error("Please provide feedback before submitting.");
      return;
    }

    if (!selectedApplication) {
      toast.error("No application selected");
      return;
    }

    try {
      const { error } = await supabase
        .from('pet_feedback')
        .insert({
          pet_id: selectedApplication.pets?.id,
          user_id: user?.id,
          adoption_application_id: selectedApplication.id,
          rating: feedbackRating,
          comment: feedbackComment
        });

      if (error) throw error;

      toast.success("Feedback Submitted", {
        description: "Thank you for sharing your adoption experience!",
      });

      setFeedbackDialogOpen(false);
      setFeedbackComment("");
      setFeedbackRating(5);
      setSelectedApplication(null);
    } catch (error: any) {
      console.error('Failed to submit feedback:', error);
      toast.error("Failed to submit feedback: " + error.message);
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case "approved": return "text-health bg-health/10 border-health";
      case "rejected": return "text-destructive bg-destructive/10 border-destructive";
      case "under_review": return "text-accent bg-accent/10 border-accent";
      default: return "text-muted-foreground bg-muted border-border";
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">My Dashboard</h1>
          <p className="text-lg text-muted-foreground">
            Manage your pets, applications, and appointments
          </p>
        </div>

        {/* Pending Volunteer Alert */}
        {volunteerStatus === 'pending' && (
          <Alert className="mb-6 border-yellow-500 bg-yellow-50">
            <Clock className="h-4 w-4 text-yellow-600" />
            <AlertTitle className="text-yellow-900">Volunteer Application Pending</AlertTitle>
            <AlertDescription className="text-yellow-800">
              Your volunteer application is currently under review. You'll be notified once it has been approved by an administrator. 
              Once approved, you'll gain access to the Volunteer Portal where you can view and sign up for volunteer activities.
            </AlertDescription>
          </Alert>
        )}

        {volunteerStatus === 'rejected' && (
          <Alert className="mb-6 border-red-500 bg-red-50">
            <X className="h-4 w-4 text-red-600" />
            <AlertTitle className="text-red-900">Volunteer Application Not Approved</AlertTitle>
            <AlertDescription className="text-red-800">
              Unfortunately, your volunteer application was not approved at this time. 
              Please contact us if you have any questions.
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 lg:w-auto">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="my-pets">My Pets</TabsTrigger>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
            <TabsTrigger value="applications">Applications</TabsTrigger>
            <TabsTrigger value="health">Health</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Portal Access Cards - Show based on role */}
            {(userRole === 'admin' || userRole === 'vet' || userRole === 'volunteer') && (
              <div className="mb-6">
                <h2 className="text-xl font-semibold mb-4">Quick Portal Access</h2>
                <div className="grid md:grid-cols-3 gap-4">
                  {userRole === 'admin' && (
                    <Card className="bg-gradient-hero shadow-soft border-0 text-white">
                      <CardHeader className="pb-3">
                        <UserCog className="h-8 w-8 mb-2" />
                        <CardTitle className="text-lg">Admin Portal</CardTitle>
                        <CardDescription className="text-white/80 text-sm">
                          Manage system operations
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Button variant="secondary" size="sm" asChild className="w-full">
                          <Link to="/admin" className="gap-2">
                            Open Portal
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                  
                  {userRole === 'vet' && (
                    <Card className="bg-gradient-to-br from-health to-health/80 shadow-soft border-0 text-white">
                      <CardHeader className="pb-3">
                        <Stethoscope className="h-8 w-8 mb-2" />
                        <CardTitle className="text-lg">Vet Portal</CardTitle>
                        <CardDescription className="text-white/80 text-sm">
                          Medical records & consultations
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Button variant="secondary" size="sm" asChild className="w-full">
                          <Link to="/vet-portal" className="gap-2">
                            Open Portal
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                  
                  {userRole === 'volunteer' && (
                    <Card className="bg-gradient-to-br from-accent to-accent/80 shadow-soft border-0 text-white">
                      <CardHeader className="pb-3">
                        <HeartHandshake className="h-8 w-8 mb-2" />
                        <CardTitle className="text-lg">Volunteer Portal</CardTitle>
                        <CardDescription className="text-white/80 text-sm">
                          Activities & contributions
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Button variant="secondary" size="sm" asChild className="w-full">
                          <Link to="/volunteer-portal" className="gap-2">
                            Open Portal
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}
            
            {/* Stats Cards */}
            <div className="grid md:grid-cols-4 gap-4">
              <Card className="shadow-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Heart className="h-4 w-4 text-love" />
                    Favorites
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{favorites.length}</div>
                </CardContent>
              </Card>
              
              <Card className="shadow-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <FileText className="h-4 w-4 text-accent" />
                    Applications
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{applications.length}</div>
                </CardContent>
              </Card>
              
              <Card className="shadow-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    Appointments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{appointments.length}</div>
                </CardContent>
              </Card>
              
              <Card className="shadow-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Bell className="h-4 w-4 text-secondary" />
                    Reminders
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{vaccinations.length}</div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle>Recent Applications</CardTitle>
                  <CardDescription>Track your adoption requests</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {applications.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No applications yet</p>
                  ) : (
                    applications.map(app => (
                      <div key={app.id} className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
                        <img 
                          src={app.pets?.image_url || 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=100&h=100&fit=crop'} 
                          alt={app.pets?.name || 'Pet'} 
                          className="h-12 w-12 rounded-full object-cover" 
                        />
                        <div className="flex-1">
                          <p className="font-semibold">{app.pets?.name || 'Unknown Pet'}</p>
                          <p className="text-sm text-muted-foreground">
                            Applied {new Date(app.submitted_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant="outline" className="capitalize">
                          {app.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle>Upcoming Appointments</CardTitle>
                  <CardDescription>Your scheduled vet visits</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {appointments.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No upcoming appointments</p>
                  ) : (
                    appointments.map(apt => (
                      <div key={apt.id} className="p-4 rounded-lg bg-muted/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold">{apt.pets?.name || 'Unknown Pet'}</p>
                          <Badge variant="outline">
                            {new Date(apt.appointment_date).toLocaleDateString()}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {new Date(apt.appointment_date).toLocaleTimeString()}
                        </p>
                        <p className="text-sm">{apt.reason}</p>
                      </div>
                    ))
                  )}
                  <Button variant="outline" className="w-full" onClick={() => setActiveTab('my-pets')}>
                    Schedule New Appointment
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="my-pets" className="space-y-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-primary" />
                  My Adopted Pets
                </CardTitle>
                <CardDescription>
                  Pets you've successfully adopted - manage their profiles and book appointments
                </CardDescription>
              </CardHeader>
              <CardContent>
                {ownedPets.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground mb-4">You haven't adopted any pets yet</p>
                    <Button asChild>
                      <Link to="/pets">Browse Available Pets</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {ownedPets.map(pet => (
                      <Card key={pet.id} className="overflow-hidden">
                        <img 
                          src={pet.image_url || 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=400&h=300&fit=crop'} 
                          alt={pet.name} 
                          className="w-full h-48 object-cover" 
                        />
                        <CardHeader className="pb-3">
                          {editingPetId === pet.id ? (
                            <div className="flex items-center gap-2">
                              <Input
                                value={editedPetName}
                                onChange={(e) => setEditedPetName(e.target.value)}
                                className="h-8"
                                autoFocus
                              />
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleUpdatePetName(pet.id)}
                              >
                                <Check className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingPetId(null);
                                  setEditedPetName('');
                                }}
                              >
                                <X className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-lg">{pet.name}</CardTitle>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingPetId(pet.id);
                                  setEditedPetName(pet.name);
                                }}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                          <CardDescription>
                            {pet.breed || pet.species} • {pet.age} {pet.age === 1 ? 'year' : 'years'} • {pet.gender}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <Badge variant="outline" className="capitalize">
                              {pet.vaccination_status?.replace('_', ' ')}
                            </Badge>
                            {pet.spayed_neutered && (
                              <Badge variant="outline">Spayed/Neutered</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Adopted {pet.adopted_at ? new Date(pet.adopted_at).toLocaleDateString() : 'Recently'}
                          </p>
                          <Dialog open={appointmentDialogOpen && selectedPet?.id === pet.id} onOpenChange={(open) => {
                            setAppointmentDialogOpen(open);
                            if (open) setSelectedPet(pet);
                            else setSelectedPet(null);
                          }}>
                            <DialogTrigger asChild>
                              <Button className="w-full" size="sm">
                                <Calendar className="h-4 w-4 mr-2" />
                                Book Appointment
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Book Vet Appointment for {pet.name}</DialogTitle>
                                <DialogDescription>
                                  Schedule a veterinary appointment for your pet
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <Label htmlFor="date">Date</Label>
                                    <div className="flex gap-2">
                                      <Input
                                        id="date"
                                        type="date"
                                        min={new Date().toISOString().split('T')[0]}
                                        value={appointmentData.appointment_date}
                                        onChange={(e) => setAppointmentData({...appointmentData, appointment_date: e.target.value})}
                                        className="flex-1"
                                      />
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        id="decrementDate"
                                        onClick={() => {
                                          const currentDate = new Date(appointmentData.appointment_date || new Date());
                                          currentDate.setDate(currentDate.getDate() - 1);
                                          const newDate = currentDate.toISOString().split('T')[0];
                                          const minDate = new Date().toISOString().split('T')[0];
                                          if (newDate >= minDate) {
                                            setAppointmentData({...appointmentData, appointment_date: newDate});
                                          }
                                        }}
                                      >
                                        -
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        id="incrementDate"
                                        onClick={() => {
                                          const currentDate = new Date(appointmentData.appointment_date || new Date());
                                          currentDate.setDate(currentDate.getDate() + 1);
                                          setAppointmentData({...appointmentData, appointment_date: currentDate.toISOString().split('T')[0]});
                                        }}
                                      >
                                        +
                                      </Button>
                                    </div>
                                  </div>
                                  <div className="space-y-2">
                                    <Label htmlFor="time">Time</Label>
                                    <div className="flex gap-2">
                                      <Input
                                        id="time"
                                        type="time"
                                        value={appointmentData.appointment_time}
                                        onChange={(e) => setAppointmentData({...appointmentData, appointment_time: e.target.value})}
                                        className="flex-1"
                                      />
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        id="decrementTime"
                                        onClick={() => {
                                          const [hours, minutes] = (appointmentData.appointment_time || '15:00').split(':').map(Number);
                                          let newHours = hours - 1;
                                          if (newHours < 0) newHours = 23;
                                          setAppointmentData({...appointmentData, appointment_time: `${String(newHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`});
                                        }}
                                      >
                                        -
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        id="incrementTime"
                                        onClick={() => {
                                          const [hours, minutes] = (appointmentData.appointment_time || '15:00').split(':').map(Number);
                                          let newHours = hours + 1;
                                          if (newHours > 23) newHours = 0;
                                          setAppointmentData({...appointmentData, appointment_time: `${String(newHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`});
                                        }}
                                      >
                                        +
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="type">Appointment Type</Label>
                                  <Select
                                    value={appointmentData.appointment_type}
                                    onValueChange={(value) => setAppointmentData({...appointmentData, appointment_type: value})}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="checkup">Regular Checkup</SelectItem>
                                      <SelectItem value="vaccination">Vaccination</SelectItem>
                                      <SelectItem value="emergency">Emergency</SelectItem>
                                      <SelectItem value="surgery">Surgery</SelectItem>
                                      <SelectItem value="dental">Dental</SelectItem>
                                      <SelectItem value="grooming">Grooming</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="reason">Reason for Visit</Label>
                                  <Textarea
                                    id="reason"
                                    placeholder="Describe the reason for the appointment..."
                                    value={appointmentData.reason}
                                    onChange={(e) => setAppointmentData({...appointmentData, reason: e.target.value})}
                                    rows={4}
                                  />
                                </div>
                                <Button onClick={handleBookAppointment} className="w-full">
                                  <Clock className="h-4 w-4 mr-2" />
                                  Confirm Appointment
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="favorites" className="space-y-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-love" />
                  My Favorite Pets
                </CardTitle>
                <CardDescription>
                  Pets you've saved for later
                </CardDescription>
              </CardHeader>
              <CardContent>
                {favorites.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No favorite pets yet</p>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {favorites.map(fav => (
                      <Card key={fav.id} className="overflow-hidden">
                        <img 
                          src={fav.pets?.image_url || 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=400&h=300&fit=crop'} 
                          alt={fav.pets?.name || 'Pet'} 
                          className="w-full h-48 object-cover" 
                        />
                        <CardHeader>
                          <CardTitle className="text-lg">{fav.pets?.name || 'Unknown Pet'}</CardTitle>
                          <CardDescription>{fav.pets?.breed || fav.pets?.species}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Button asChild className="w-full">
                            <Link to={`/pets/${fav.pets?.id}`}>View Details</Link>
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="applications" className="space-y-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Adoption Applications</CardTitle>
                <CardDescription>
                  View and track your adoption requests
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {applications.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No applications yet</p>
                ) : (
                  applications.map(app => (
                    <div key={app.id} className="flex items-center gap-4 p-4 rounded-lg border border-border">
                      <img 
                        src={app.pets?.image_url || 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=100&h=100&fit=crop'} 
                        alt={app.pets?.name || 'Pet'} 
                        className="h-20 w-20 rounded-lg object-cover" 
                      />
                      <div className="flex-1 space-y-1">
                        <h3 className="font-semibold text-lg">{app.pets?.name || 'Unknown Pet'}</h3>
                        <p className="text-sm text-muted-foreground">
                          Submitted on {new Date(app.submitted_at).toLocaleDateString()}
                        </p>
                        <Badge variant="outline" className="capitalize">
                          {app.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="flex gap-2">
                        {app.status === "approved" && (
                          <Dialog open={feedbackDialogOpen && selectedApplication?.id === app.id} onOpenChange={(open) => {
                            setFeedbackDialogOpen(open);
                            if (open) setSelectedApplication(app);
                            else setSelectedApplication(null);
                          }}>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <MessageSquare className="w-4 h-4 mr-2" />
                                Add Feedback
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Share Your Adoption Experience</DialogTitle>
                                <DialogDescription>
                                  Help future adopters by sharing your experience with {app.pets?.name}
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <Label>Rating</Label>
                                  <div className="flex gap-2 mt-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <button
                                        key={star}
                                        onClick={() => setFeedbackRating(star)}
                                        className={`text-2xl ${star <= feedbackRating ? "text-yellow-500" : "text-gray-300"}`}
                                      >
                                        ★
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <Label htmlFor="feedback">Your Feedback</Label>
                                  <Textarea
                                    id="feedback"
                                    placeholder="Share your experience with this pet..."
                                    value={feedbackComment}
                                    onChange={(e) => setFeedbackComment(e.target.value)}
                                    rows={5}
                                  />
                                </div>
                                <Button onClick={handleSubmitFeedback} className="w-full">
                                  Submit Feedback
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="health" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-primary" />
                    Appointments
                  </CardTitle>
                  <CardDescription>Manage vet appointments</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {appointments.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No upcoming appointments</p>
                  ) : (
                    appointments.map(apt => (
                      <div key={apt.id} className="p-4 rounded-lg bg-muted/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold">{apt.pets?.name || 'Unknown Pet'}</p>
                          <Badge variant="outline">
                            {new Date(apt.appointment_date).toLocaleDateString()}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {new Date(apt.appointment_date).toLocaleTimeString()}
                        </p>
                        <p className="text-sm">{apt.reason}</p>
                      </div>
                    ))
                  )}
                  <Button className="w-full" onClick={() => setActiveTab('my-pets')}>
                    Book New Appointment
                  </Button>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Stethoscope className="h-5 w-5 text-health" />
                    Vaccination Reminders
                  </CardTitle>
                  <CardDescription>Keep track of important vaccinations</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {vaccinations.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No upcoming vaccinations</p>
                  ) : (
                    vaccinations.map(vax => (
                      <div key={vax.id} className="p-4 rounded-lg bg-muted/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold">{vax.pets?.name || 'Unknown Pet'}</p>
                          <Badge variant="outline" className="text-health border-health">
                            {vax.status}
                          </Badge>
                        </div>
                        <p className="text-sm">{vax.vaccine_name} Vaccination</p>
                        <p className="text-sm text-muted-foreground">
                          Due: {new Date(vax.due_date).toLocaleDateString()}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="profile" className="space-y-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Account Settings
                </CardTitle>
                <CardDescription>
                  Manage your profile and preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {profileEditing ? (
                  <>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <Input
                          id="firstName"
                          value={profileData.first_name}
                          onChange={(e) => setProfileData({...profileData, first_name: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input
                          id="lastName"
                          value={profileData.last_name}
                          onChange={(e) => setProfileData({...profileData, last_name: e.target.value})}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={profileData.phone}
                        onChange={(e) => setProfileData({...profileData, phone: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Address</Label>
                      <Input
                        id="address"
                        value={profileData.address}
                        onChange={(e) => setProfileData({...profileData, address: e.target.value})}
                      />
                    </div>
                    <div className="grid md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="city">City</Label>
                        <Input
                          id="city"
                          value={profileData.city}
                          onChange={(e) => setProfileData({...profileData, city: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="state">State</Label>
                        <Input
                          id="state"
                          value={profileData.state}
                          onChange={(e) => setProfileData({...profileData, state: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="zip">ZIP Code</Label>
                        <Input
                          id="zip"
                          value={profileData.zip_code}
                          onChange={(e) => setProfileData({...profileData, zip_code: e.target.value})}
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleUpdateProfile}>Save Changes</Button>
                      <Button variant="outline" onClick={() => {
                        setProfileEditing(false);
                        fetchProfile();
                      }}>
                        Cancel
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Email</p>
                      <p className="text-muted-foreground">{user?.email}</p>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Name</p>
                        <p className="text-muted-foreground">
                          {profileData.first_name} {profileData.last_name}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Phone</p>
                        <p className="text-muted-foreground">{profileData.phone || 'Not set'}</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Address</p>
                      <p className="text-muted-foreground">
                        {profileData.address || 'Not set'}
                        {profileData.city && `, ${profileData.city}`}
                        {profileData.state && `, ${profileData.state}`}
                        {profileData.zip_code && ` ${profileData.zip_code}`}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Member Since</p>
                      <p className="text-muted-foreground">
                        {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <Button onClick={() => setProfileEditing(true)}>Edit Profile</Button>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Dashboard;
