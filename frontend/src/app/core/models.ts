export interface LeadListItem {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  source: string;
  status: string;
  owner: string;
  createdDate: string;
}

export interface LeadPage {
  leads: LeadListItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface ActivityItem {
  title: string;
  description: string;
  date: string;
}

export interface LeadDetails {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  source: string;
  status: string;
  owner: string;
  createdDate: string;
  jobTitle: string;
  industry: string;
  employeeCount: string;
  region: string;
  enquirySource: string;
  leadSource: string;
  rating: string;
  activities: ActivityItem[];
  activitiesLoaded: boolean;
  activitiesError: string;
}
