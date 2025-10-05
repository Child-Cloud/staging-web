import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wrench, CreditCard, Award, ArrowRight, Users, Download, Settings, Sparkles } from "lucide-react";
import { useLocation } from "wouter";

export default function Tools() {
  const [, setLocation] = useLocation();

  const tools = [
    {
      id: "student-cards",
      title: "Student Cards",
      description: "Create professional student ID cards with customizable templates, fields, and designs",
      icon: CreditCard,
      status: "available",
      color: "blue",
      features: ["Multiple Templates", "Custom Fields", "Bulk Generation", "Print Ready"],
      action: () => setLocation("/tools/student-cards")
    },
    {
      id: "certificates",
      title: "Certificates",
      description: "Generate beautiful certificates for achievements, completion, and recognition",
      icon: Award,
      status: "coming-soon",
      color: "purple",
      features: ["Award Templates", "Custom Text", "Digital Signatures", "Bulk Creation"],
      action: () => {} // Placeholder for future implementation
    }
  ];

  return (
    <div className="space-y-6" data-testid="page-tools">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-indigo-100 rounded-lg dark:bg-indigo-900">
            <Wrench className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Tools</h1>
            <p className="text-muted-foreground">
              Powerful tools to streamline your school administration
            </p>
          </div>
        </div>
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tools.map((tool) => {
          const Icon = tool.icon;
          const isAvailable = tool.status === "available";
          
          return (
            <Card 
              key={tool.id} 
              className={`relative overflow-hidden transition-all duration-200 hover:shadow-lg ${
                isAvailable ? 'cursor-pointer hover:scale-[1.02]' : 'opacity-75'
              }`}
              data-testid={`tool-card-${tool.id}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-lg ${
                    tool.color === 'blue' 
                      ? 'bg-blue-100 dark:bg-blue-900' 
                      : 'bg-purple-100 dark:bg-purple-900'
                  }`}>
                    <Icon className={`h-6 w-6 ${
                      tool.color === 'blue' 
                        ? 'text-blue-600 dark:text-blue-400' 
                        : 'text-purple-600 dark:text-purple-400'
                    }`} />
                  </div>
                  {!isAvailable && (
                    <div className="flex items-center space-x-1 text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
                      <Sparkles className="h-3 w-3" />
                      <span>Coming Soon</span>
                    </div>
                  )}
                </div>
                <CardTitle className="text-lg">{tool.title}</CardTitle>
                <CardDescription className="text-sm">
                  {tool.description}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Features List */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-muted-foreground">Features:</h4>
                  <div className="grid grid-cols-2 gap-1">
                    {tool.features.map((feature, index) => (
                      <div key={index} className="flex items-center space-x-1 text-xs text-muted-foreground">
                        <div className={`w-1.5 h-1.5 rounded-full ${
                          tool.color === 'blue' ? 'bg-blue-500' : 'bg-purple-500'
                        }`} />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Button */}
                <Button 
                  onClick={tool.action}
                  disabled={!isAvailable}
                  className={`w-full ${
                    tool.color === 'blue' 
                      ? 'bg-blue-600 hover:bg-blue-700' 
                      : 'bg-purple-600 hover:bg-purple-700'
                  }`}
                  data-testid={`button-launch-${tool.id}`}
                >
                  {isAvailable ? (
                    <>
                      <span>Launch Tool</span>
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  ) : (
                    <>
                      <span>Coming Soon</span>
                      <Sparkles className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </CardContent>

              {/* Gradient overlay for visual appeal */}
              <div className={`absolute top-0 right-0 w-20 h-20 opacity-10 ${
                tool.color === 'blue' 
                  ? 'bg-gradient-to-br from-blue-400 to-blue-600' 
                  : 'bg-gradient-to-br from-purple-400 to-purple-600'
              } rounded-bl-full`} />
            </Card>
          );
        })}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <Users className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Available Tools</p>
                <p className="text-2xl font-bold">{tools.filter(t => t.status === 'available').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <Download className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Total Downloads</p>
                <p className="text-2xl font-bold">0</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <Settings className="h-8 w-8 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground">Coming Soon</p>
                <p className="text-2xl font-bold">{tools.filter(t => t.status === 'coming-soon').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Info Banner */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 border-blue-200 dark:border-blue-800">
        <CardContent className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg dark:bg-blue-900">
              <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-medium text-blue-900 dark:text-blue-100">More Tools Coming Soon!</h3>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                We're constantly adding new tools to help streamline your school operations. 
                Stay tuned for certificates, reports, and more administrative tools.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}